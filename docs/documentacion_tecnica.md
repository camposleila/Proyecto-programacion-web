# Documentación técnica: ERP y POS "Tarantines"

Proyecto de Cátedra, Programación Web, Ciclo 02-2026. Caso de negocio 1.

Repositorio: [Proyecto-programacion-web](https://github.com/camposleila/Proyecto-programacion-web.git)

Investigación IEEE: [Paper de investigación y estimacion de costos](paper-investigacion-proyecto.pdf)

| Rol (es) | Integrante del equipo | Carnet| 
|---|---| ---|
| Project manager y Scrum master | Leila Campos | 00141525 |
| DBA y Desarrollador Backend | Carlos Mogollón | 00181425 |
| Desarrollador Backend | Johalmo Estrada | 00138821 |
| Desarrollador Backend | Manuel Tobar | 00067425 |
| Desarrollador Backend | Andy Ochoa | 00064825 |
| Desarrollador Frontend | Victor Rivera | 00063925 |
| Desarrollador Frontend | Claudia Pocasangre | 00005225 |
| Desarrollador Frontend | Ernesto Palacios | 00119525 |

Este documento describe la solución implementada por el grupo Mirror Tech en la solución al caso de negocio implementado como proyecto final de catedra de programación. 

El restaurante Tarantines es un restaurante típico con distintas opciones salvadoreñas, en el cual se implementó una pagina que permite realizar ventas, facturaciones, inventario, recetas, compras, proveedores, caja, flujos y la gestión de empleados. 

## Índice

1. Arquitectura general y stack tecnológico
2. Estructura de carpetas y responsabilidades
3. Modelo de datos
4. API REST: autenticación, roles, endpoints y flujos críticos
5. Configuración, ejecución local y estado de pruebas
6. Estado de implementación
7. Errores frecuentes

---

## 1. Arquitectura general y stack tecnológico

### 1.1 Vista general

El sistema sigue una arquitectura cliente-servidor de tres capas:

```
┌────────────────────────┐   HTTP + JSON    ┌──────────────────────────┐   SQL (pg)   ┌──────────────────────┐
│  Frontend (SPA)        │  ─────────────►  │  Backend (API REST)      │  ─────────►  │  PostgreSQL 16       │
│  React 18 + Vite 5     │  Authorization:  │  Node.js + Express 4     │  Pool de     │  (contenedor Docker) │
│  Tailwind CSS          │  Bearer <JWT>    │  /api/*                  │  conexiones  │  base: origenes_sv   │
│  puerto 5173           │  ◄─────────────  │  puerto 3000             │  ◄─────────  │  puerto 5433         │
└────────────────────────┘                  └──────────────────────────┘              └──────────────────────┘
```

- **Frontend:** aplicación de una sola página (SPA). Todas las llamadas a la API pasan por `frontend/src/services/api.js`, que usa `fetch`, agrega el token JWT guardado en `localStorage` y convierte cualquier respuesta con error HTTP en una excepción con el `mensaje` del backend.
- **Backend:** API REST en Express. Todas las rutas cuelgan de `/api` (`backend/app.js`). La lógica de negocio vive en controladores o directamente en los archivos de rutas (ver sección 2).
- **Base de datos:** PostgreSQL 16 en Docker. El backend usa un único `Pool` de `pg` (`backend/config/db.js`) y la función `withTransaction` para operaciones de varias sentencias.
- **Archivos:** las imágenes de productos se guardan en `backend/uploads/productos/` y se sirven como estáticos en `/uploads/...`. Cuando el backend corre en Docker, se guardan en la carpeta `uploads/productos/` de la raíz del proyecto, que `docker-compose.yml` monta en `/app/uploads` del contenedor.

### 1.2 Stack tecnológico (versiones de `package.json`)

| Capa | Tecnología | Uso |
|---|---|---|
| Frontend | React `^18.3.1`, React DOM | Componentes y hooks (`useState`, `useEffect`, `useContext`) |
| Frontend | React Router DOM `^6.28.0` | Enrutamiento y rutas protegidas por rol |
| Frontend | Vite `^5.4.11` + `@vitejs/plugin-react` | Servidor de desarrollo (puerto 5173) y build |
| Frontend | Tailwind CSS `^3.4.15`, PostCSS, Autoprefixer | Estilos |
| Frontend | `@react-pdf/renderer` `^3.4.4` | Generación del PDF de la factura / CCF |
| Frontend | `lucide-react` | Iconos |
| Backend | Node.js (ES Modules, `"type": "module"`) | Entorno de ejecución (versión mínima en la sección 5.1) |
| Backend | Express `^4.21.0` | Servidor HTTP y enrutamiento |
| Backend | `pg` `^8.11.0` | Cliente de PostgreSQL (consultas parametrizadas `$1, $2`) |
| Backend | `jsonwebtoken` `^9.0.0` | Emisión y verificación de JWT |
| Backend | `bcryptjs` `^2.4.0` | Hash de contraseñas |
| Backend | `multer` `^2.5.0` | Subida de imágenes de productos |
| Backend | `cors`, `dotenv` | CORS y variables de entorno |
| Base de datos | PostgreSQL 16 (`postgres:16-alpine`) | Persistencia, vía `docker-compose.yml` |

### 1.3 Comunicación entre capas

- **Protocolo:** HTTP con cuerpos JSON (`Content-Type: application/json`), excepto la subida de imágenes (`multipart/form-data`).
- **Autenticación:** JWT en el encabezado `Authorization: Bearer <token>`.
- **Formato de respuesta acordado por el equipo:** `{ "ok": true, "data": ... }` en éxito y `{ "ok": false, "mensaje": "..." }` en error. Los módulos de turnos, compras, cuentas por pagar y proveedores usan llaves propias en éxito (por ejemplo `{ "turno": ... }`, `{ "compras": [...] }`); el detalle está en cada endpoint de la sección 4.
- **Errores:** `middleware/errorHandler.js` responde `404` en JSON para rutas inexistentes y `500` con `"Error interno del servidor"` para errores no controlados. Los errores de negocio se lanzan con `err.status` (400, 403, 404, 409).
- **CORS:** habilitado de forma global con `cors()` para que el frontend (puerto 5173) consuma la API (puerto 3000).

---

## 2. Estructura de carpetas y responsabilidades

```
Proyecto-programacion-web/
├── backend/
│   ├── app.js                  Configuración de Express (CORS, JSON, /uploads, /api, errores)
│   ├── server.js               Arranque del servidor y cierre ordenado del Pool
│   ├── config/
│   │   ├── env.js              Carga el .env de la raíz del proyecto
│   │   └── db.js               Pool de pg, query() y withTransaction()
│   ├── middleware/
│   │   ├── auth.js             verificarToken y permitirRoles(...roles)
│   │   ├── errorHandler.js     notFound (404) y errorHandler (global)
│   │   └── subirImagen.js      multer: JPG/PNG/WEBP de hasta 2 MB
│   ├── routes/                 Un archivo por módulo; index.js los monta bajo /api
│   ├── controllers/            Lógica de negocio por módulo
│   ├── scripts/
│   │   ├── setup-db.js         Crea usuario, base, esquema y semilla (db:setup / db:reset)
│   │   └── crear-admin.js      Crea el usuario administrador inicial (db:admin)
│   ├── uploads/productos/      Imágenes subidas (no versionadas)
│   ├── datos_quemados/         JSON de ejemplo de la fase inicial (el código ya no lo usa)
│   ├── tests/                  Vacía (ver sección 5.4)
│   ├── Dockerfile              Imagen del backend (node:22-alpine, corre como el usuario node)
│   ├── .dockerignore           Archivos que no se copian a la imagen
│   └── package.json            Dependencias y scripts del backend
├── database/
│   ├── 01_schema.sql           Esquema: 30 tablas, índices y 1 vista
│   ├── 02_datos_semilla.sql    Datos iniciales (roles, sucursales, cajas, parámetros, etc.)
│   └── origenes_sv_completo.sql  Volcado de referencia; setup-db.js no lo usa
├── frontend/
│   ├── index.html, vite.config.js, tailwind.config.js, postcss.config.js
│   ├── package.json            Dependencias y scripts del frontend
│   ├── .env.example            Plantilla de VITE_API_URL
│   └── src/
│       ├── App.jsx             Definición de rutas
│       ├── main.jsx            Punto de entrada
│       ├── index.css           Estilos globales y clases de Tailwind reutilizables
│       ├── pages/              Una página por módulo, más Login.jsx y ProximamentePage.jsx (página no encontrada)
│       ├── components/         caja, checkout, compras, dashboard, factura, inventario, layout, pos, ui
│       ├── context/            CarritoContext (estado del carrito del POS)
│       ├── services/           api.js y un servicio por módulo
│       ├── utils/              constantes (roles por ruta, métodos de pago), sesión, formatos, dinero,
│       │                       validaciones de pago y conversión del logo SVG a PNG para el PDF
│       ├── assets/             tarantines_logo.svg
│       └── data/               productos-demo.json (respaldo si la API no responde)
├── docs/                       documentacion_tecnica.md
├── postman/                    Colección de Postman (origenes_sv.postman_collection.json)
├── uploads/productos/          Imágenes subidas cuando el backend corre en Docker (se crea al levantarlo)
├── docker-compose.yml          Servicios db (PostgreSQL) y backend (API)
├── .env.example                Plantilla de variables de entorno del backend
└── README.md                   Presentación del proyecto y arranque rápido
```

### 2.1 Backend: módulos

| Módulo | Ruta base | Archivo de rutas | Lógica en |
|---|---|---|---|
| Salud | `/api/health` | `routes/index.js` | `controllers/controllers.js` |
| Autenticación | `/api/auth` | `auth.routes.js` | `auth.controller.js` |
| Sucursales | `/api/sucursales` | `sucursales.routes.js` | `sucursales.controller.js` |
| Roles | `/api/roles` | `roles.routes.js` | `roles.controller.js` |
| Empleados | `/api/empleados` | `empleados.routes.js` | `empleados.controller.js` |
| Usuarios | `/api/usuarios` | `usuarios.routes.js` | `usuarios.controller.js` |
| Categorías | `/api/categorias` | `categorias.routes.js` | `categorias.controller.js` |
| Insumos | `/api/insumos` | `insumos.routes.js` | `insumos.controller.js` |
| Productos y recetas | `/api/productos` | `productos.routes.js` | `productos.controller.js` |
| Inventario | `/api/inventario` | `inventario.routes.js` | `inventario.controller.js` |
| Traslados | `/api/traslados` | `traslados.routes.js` | `traslados.controller.js` |
| Clientes | `/api/clientes` | `clientes.routes.js` | `clientes.controller.js` |
| Ventas | `/api/ventas` | `ventas.routes.js` | `ventas.controller.js` |
| Caja y turnos | `/api/turnos` | `turnos.routes.js` | En el mismo archivo de rutas |
| Proveedores | `/api/proveedores` | `proveedores.routes.js` | En el mismo archivo de rutas |
| Compras | `/api/compras` | `compras.routes.js` | En el mismo archivo de rutas |
| Cuentas por pagar | `/api/cuentasporpagar` | `cuentasporpagar.routes.js` | En el mismo archivo de rutas |
| Planillas | `/api/planillas` | `planillas.routes.js` | `planillas.controller.js` |
| Parámetros legales | `/api/parametros-legales` | `parametros-legales.routes.js` | `parametros.controller.js` |
| Tramos de renta | `/api/tramos-renta` | `tramos-renta.routes.js` | `parametros.controller.js` |

### 2.2 Frontend: páginas y rutas

Todas las rutas, salvo `/login`, pasan por `RutaProtegida`, que exige sesión y verifica el rol con `ROLES_POR_RUTA` (`utils/constantes.js`). Si el rol no tiene acceso, redirige a la ruta inicial del rol (`/inventario` para Barista-Cocinero; `/catalogo` para el resto).

| Ruta | Página | Roles con acceso | Estado |
|---|---|---|---|
| `/login` | `Login.jsx` | Público | Funcional |
| `/catalogo` | `CatalogoPage.jsx` (POS) | Administrador, Gerente, Cajero | Funcional |
| `/checkout` | `CheckoutPage.jsx` | Administrador, Gerente, Cajero | Funcional |
| `/documento/:id` | `DocumentoPage.jsx` (factura/CCF en PDF) | Administrador, Gerente, Cajero | Funcional |
| `/resumen` | `ResumenPage.jsx` (indicadores) | Administrador, Gerente | Funcional |
| `/inventario` | `InventarioPage.jsx` | Administrador, Gerente, Barista-Cocinero | Funcional |
| `/compras` | `ComprasPage.jsx` | Administrador, Gerente | Funcional |
| `/caja` | `CajaPage.jsx` | Administrador, Gerente, Cajero | Funcional |
| `/ventas` | `VentasPage.jsx` (historial, indicadores y anulación) | Administrador, Gerente, Cajero | Funcional |
| `/personal` | `PersonalPage.jsx` (empleados, planillas, parámetros legales y usuarios) | Administrador, Gerente | Funcional |
| `/administracion` | `AdministracionPage.jsx` (alta, edición y activación de sucursales) | Administrador | Funcional |

La restricción por rol del frontend solo controla la navegación. La autorización real la aplica el backend en cada endpoint (sección 4.2).

---

## 3. Modelo de datos

El esquema está en `database/01_schema.sql`. Y el diagrama entidad-relación (modelo relacional) de la base se puede consultar en `database/modelo-relacional.png`

Convenciones: tablas y columnas en minúsculas y `snake_case`; llaves primarias `INT GENERATED ALWAYS AS IDENTITY`; montos en `NUMERIC(12,2)`; cantidades de inventario en `NUMERIC(12,3)` o `NUMERIC(14,3)`; estados controlados con `CHECK`.

El esquema contiene **30 tablas**, 8 índices (7 sobre llaves foráneas y 1 sobre `venta.fecha`), 1 índice único parcial y 1 vista.

### 3.1 Organización y autenticación

| Tabla | Propósito | Campos y reglas clave |
|---|---|---|
| `sucursal` | Sucursales del negocio | `id_sucursal` clave primaria, `nombre`, `direccion`, `telefono`, `activa` |
| `rol` | Roles del sistema | `id_rol` clave primaria, `nombre` único. Semilla: Administrador, Gerente, Cajero, Barista-Cocinero |
| `empleado` | Personal | `id_empleado` clave primaria, `id_sucursal`,  `nombres`, `apellidos`,  `dui` único, `nit`, `numero_isss`, `numero_afp`, `cargo`, `salario_mensual >= 0`, `fecha_ingreso`, `activo` |
| `usuario` | Acceso al sistema | `id_usuario` clave primaria, `id_empleado` único (1 usuario por empleado), `id_rol`, `nombre_usuario` único, `password_hash` (bcrypt), `activo` |

### 3.2 Inventario y recetas

| Tabla | Propósito | Campos y reglas clave |
|---|---|---|
| `unidad_medida` | Unidades (g, ml, unidad, etc.) | `id_unidad` clave primaria, `nombre` único, `abreviatura` |
| `categoria` | Categorías de productos | `id_categoria`, `nombre` único |
| `insumo` | Materia prima y productos empacados | `id_insumo` clave primaria, `nombre`, `id_unidad`, `costo_promedio`, `stock_minimo`, `activo` |
| `producto` | Productos a la venta | `id_producto`clave primaria, `id_categoria`, `nombre`, `tipo_producto` `ELABORADO` o `REVENTA`, `precio_venta` (IVA incluido), `imagen_url`, `activo` |
| `receta_detalle` | Insumos que consume cada producto | PK (`id_producto`, `id_insumo`), `cantidad > 0` |
| `inventario_sucursal` | Existencia por sucursal | PK (`id_sucursal`, `id_insumo`), `existencia >= 0` |
| `movimiento_inventario` | Historial (kardex) | `id_movimiento` clave primaria, `id_sucursal`, `id_insumo`, `id_usuario`,   `tipo_movimiento`: `COMPRA`, `VENTA`, `AJUSTE`, `ANULACION`, `TRASLADO`; `cantidad` positiva entra y negativa sale; `referencia`, `id_referencia`, `fecha` |
| `traslado` | Pedido de insumos entre sucursales | `id_traslado`, `id_sucursal_origen` ≠ `id_sucursal_destino`, ( `id_usuario_solicita`, `id_usuario_responde` ) referencia a `id_usuario`  ; `estado`: `PENDIENTE`, `APROBADO`, `RECHAZADO`, `CANCELADO`, `nota`, `motivo_respuesta`, `fecha_solicitud`, `fecha_respuesta` | 
| `traslado_detalle` | Insumos del traslado | PK (`id_traslado`, `id_insumo`), `cantidad > 0` |

**Regla de diseño:** todo producto vendible tiene receta. Un producto de reventa (empacado) tiene una receta de 1 unidad de su insumo empacado; así el descuento de stock usa la misma lógica para los dos tipos.

**Vista `vw_alertas_stock_minimo`:** lista los insumos activos cuya `existencia` en `inventario_sucursal` es menor o igual a su `stock_minimo`, por sucursal.

### 3.3 Ventas y facturación

| Tabla | Propósito | Campos y reglas clave |
|---|---|---|
| `cliente` | Clientes | `id_cliente` clave primaria, `nombre`, `nit`, `nrc`, `dui`, `email`, `giro`, `direccion`, `es_contribuyente` (por defecto `false`) |
| `correlativo_documento` | Numeración de documentos | `id_correlativo` clave primaria, `id_sucursal`, `tipo_documento` `FACTURA` o `CCF`, `serie`, `ultimo_numero` (por defecto 0); único (`id_sucursal`, `tipo_documento`, `serie`) |
| `venta` | Cabecera del documento | `id_venta` clave primaria, `id_sucursal`, `id_turno`, `id_usuario`, `id_cliente` (opcional, obligatorio en CCF); `tipo_documento` `FACTURA` o `CCF`; `serie`, `numero_documento`, `fecha`; `descuento >= 0`, `nota` (opcional, nota para cocina, máximo 250 caracteres), `subtotal`, `iva`, `total`; `estado` `EMITIDA` o `ANULADA`; único (`id_sucursal`, `tipo_documento`, `serie`, `numero_documento`) |
| `venta_detalle` | Líneas de la venta | `id_venta_detalle` clave primaria, `id_venta`, `id_producto`, `cantidad > 0` (entero), `precio_unitario`, `total_linea` |
| `venta_pago` | Pagos (permite pago mixto) | `id_venta_pago` clave primaria, `id_venta`, `metodo_pago`: `EFECTIVO`, `TARJETA`, `BITCOIN`, `CHIVO`; `monto > 0`; `referencia` (voucher o hash) |

**Cálculo del IVA:** los precios incluyen IVA del 13 %. `subtotal = total / 1.13` e `iva = total - subtotal`. En el CCF el IVA se muestra separado.

### 3.4 Caja, turnos, compras y cuentas por pagar

| Tabla | Propósito | Campos y reglas clave |
|---|---|---|
| `caja` | Cajas físicas por sucursal | `id_caja` clave primaria, `id_sucursal`, `nombre` |
| `turno_caja` | Apertura y cierre de caja | `id_turno` clave primaria, `id_caja`, `id_usuario`, `fecha_apertura`, `monto_apertura >= 0`, `fecha_cierre`; `estado` `ABIERTO` o `CERRADO`. Índice único parcial `ux_turno_caja_uno_abierto`: **solo un turno abierto por caja** |
| `cierre_caja_detalle` | Cuadre por método de pago | PK (`id_turno`, `metodo_pago`); `metodo_pago`: `EFECTIVO`, `TARJETA`, `BITCOIN`, `CHIVO`; `monto_esperado` (sistema), `monto_contado` (cajero); `diferencia` es columna calculada (`contado - esperado`) |
| `proveedor` | Proveedores | `id_proveedor` clave primaria, `nombre`, `nit`, `nrc`, `telefono`, `correo`, `activo` |
| `compra` | Factura de compra | `id_compra` clave primaria, `id_proveedor`, `id_sucursal`, `id_usuario`, `numero_documento`, `fecha_compra`, `condicion_pago` `CONTADO` o `CREDITO`; `subtotal`, `iva`, `total`; `estado` `REGISTRADA` o `ANULADA`; único (`id_proveedor`, `numero_documento`) |
| `compra_detalle` | Insumos comprados | `id_compra_detalle` clave primaria, `id_compra`, `id_insumo`, `cantidad > 0`, `costo_unitario >= 0` |
| `cuenta_por_pagar` | Deuda por compra a crédito | `id_cuenta` clave primaria, `id_compra` único; `monto_original`, `saldo`, `fecha_vencimiento`; `estado` `PENDIENTE`, `PARCIAL` o `PAGADA` |
| `pago_proveedor` | Abonos a la cuenta | `id_pago` clave primaria, `id_cuenta`, `monto > 0`, `metodo_pago`, `fecha` |

### 3.5 Planilla (nómina)

| Tabla | Propósito | Campos y reglas clave |
|---|---|---|
| `parametro_legal` | Porcentajes y topes legales | `clave` clave primaria, `valor`, `descripcion`, `vigente_desde`. Semilla: `ISSS_PORCENTAJE` 0.03, `ISSS_TOPE_MENSUAL` 1000.00, `AFP_PORCENTAJE` 0.0725, `IVA_PORCENTAJE` 0.13 |
| `tramo_renta` | Tabla de retención de renta | `id_tramo` clave primaria, `periodicidad` (por defecto `QUINCENAL`), `tramo`, `desde`, `hasta` (NULL = en adelante), `porcentaje_exceso`, `sobre_exceso`, `cuota_fija`; único (`periodicidad`, `tramo`). Semilla: 4 tramos QUINCENALES |
| `planilla` | Cabecera por sucursal y quincena | `id_planilla` clave primaria, `id_sucursal`, `anio`, `mes` (1 a 12), `quincena` (1 o 2), `fecha_inicio`, `fecha_fin`; `estado` `BORRADOR`, `APROBADA` o `PAGADA`; `fecha_pago` e `id_usuario_paga` (se llenan al marcarla como pagada); único (`id_sucursal`, `anio`, `mes`, `quincena`) |
| `planilla_detalle` | Cálculo por empleado | `id_planilla_detalle` clave primaria, `id_planilla`, `id_empleado`, `salario_quincenal`, `otros_ingresos`, `isss`, `afp`, `renta`, `otras_deducciones`, `salario_neto`; único (`id_planilla`, `id_empleado`) |

Los porcentajes y tramos se guardan en tablas para poder actualizarlos sin cambiar el código.

## 4. API REST: autenticación, roles, endpoints y flujos críticos

URL base en desarrollo: `http://localhost:3000/api`.

### 4.1 Autenticación con JWT

1. `POST /auth/login` valida `nombre_usuario` y `password` (comparado con `password_hash` mediante bcrypt) y firma un JWT con `JWT_SECRET` que vence en **8 horas**.
2. El frontend guarda el token en `localStorage` y `services/api.js` lo envía en cada petición como `Authorization: Bearer <token>`.
3. `verificarToken` (`middleware/auth.js`) valida la firma y la vigencia del token y, en cada petición, consulta en la base de datos el usuario indicado en el token. Con los datos actuales de la base llena `req.usuario` con cuatro llaves: `id_usuario`, `id_empleado`, `id_sucursal` y `rol`. El resto de controladores depende de estas llaves. Así, un usuario desactivado pierde el acceso de inmediato y un cambio de rol o de sucursal se aplica en la siguiente petición, sin esperar a que el token venza.
4. `permitirRoles('Administrador', 'Gerente', ...)` responde `403` si el rol del usuario no está en la lista.

Respuestas de autenticación comunes:

- `401` `"Token no proporcionado"`: falta el encabezado o no empieza con `Bearer `.
- `401` `"Token invalido o vencido"`.
- `401` `"Tu usuario está inactivo; inicia sesión de nuevo"`: el token es válido, pero el usuario ya no existe o fue desactivado.
- `403` `"No tienes permiso para realizar esta accion"`.

### 4.2 Matriz de permisos por endpoint (backend)

"Token" significa que basta con estar autenticado, con cualquier rol.

| Recurso | Lectura | Escritura |
|---|---|---|
| `/auth/login` | Público | — |
| `/auth/me` | Token | — |
| `/sucursales` | Token (`?todas=true` solo Administrador) | Administrador |
| `/roles`, `/usuarios` | Administrador | Administrador |
| `/empleados` | Administrador, Gerente | Administrador, Gerente |
| `/categorias`, `/insumos`, `/productos` | Token | Administrador, Gerente |
| `/inventario`, `/inventario/movimientos` | Token | Administrador, Gerente |
| `/traslados` | Administrador, Gerente | Administrador, Gerente |
| `/clientes` | Token | Token |
| `/ventas` | Administrador, Gerente, Cajero | Crear: Administrador, Gerente, Cajero. Anular: Administrador, Gerente |
| `/turnos` | Administrador, Gerente, Cajero | Administrador, Gerente, Cajero |
| `/proveedores`, `/compras`, `/cuentasporpagar` | Administrador, Gerente | Administrador, Gerente |
| `/planillas` | Administrador, Gerente | Administrador, Gerente |
| `/parametros-legales` | Administrador, Gerente | Administrador |
| `/tramos-renta` | Administrador, Gerente | — |

**Alcance por sucursal:** varios módulos limitan los datos según el token. En ventas, el Cajero solo ve sus ventas y el Gerente solo ve y anula las de su sucursal. En turnos, compras, cuentas por pagar, traslados, planillas y movimientos manuales de inventario, el Gerente opera solo con su sucursal y el Administrador con todas.

### 4.3 Endpoint de salud

#### GET /health
Roles: Público
Respuesta 200: `{ "ok": true, "baseDatos": "origenes_sv", "productos": <cantidad de productos> }`

### 4.4 Contrato de autenticación y organización (Fase 1)

### Autenticación (Backend 4 + Frontend 4)

#### POST /auth/login
Roles: Público
Descripción: inicia sesión. Devuelve un token JWT (vence en 8 horas) y los datos básicos del usuario.

Body:

```json
{ "nombre_usuario": "admin", "password": "admin123" }
```

Respuesta 200:

```json
{
  "ok": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "usuario": {
      "id_usuario": 1,
      "nombre_usuario": "admin",
      "rol": "Administrador",
      "id_sucursal": 1
    }
  }
}
```

Errores:
- 400: falta `nombre_usuario` o `password`.
- 401: usuario o contraseña incorrectos (mismo mensaje en ambos casos).
- 403: el usuario está inactivo.

El frontend guarda el token y lo envía en cada petición con el encabezado `Authorization: Bearer <token>` (lo hace `services/api.js`).

---

#### GET /auth/me
Roles: Todos (requiere token)
Descripción: devuelve el usuario autenticado. Sirve para saber quién está conectado al recargar la página.

Respuesta 200:

```json
{
  "ok": true,
  "data": {
    "id_usuario": 1,
    "nombre_usuario": "admin",
    "rol": "Administrador",
    "id_empleado": 1,
    "id_sucursal": 1,
    "nombres": "Administrador",
    "apellidos": "Sistema"
  }
}
```

Errores:
- 401: no hay token, es inválido o venció; o el usuario ya no existe o está inactivo.


## -------------------------------------------------------------------------------------- ##


### Sucursales, roles, empleados y usuarios (Backend 4 + Frontend 4)

Todas las rutas requieren el encabezado `Authorization: Bearer <token>`.
Respuestas: `{ "ok": true, "data": ... }` o `{ "ok": false, "mensaje": "..." }`.

---

#### GET /sucursales
Roles: Todos
Descripción: lista las sucursales activas, ordenadas por nombre. Cada sucursal incluye `activa` y `cajas` (número de cajas registradas).
Con `?todas=true`, el Administrador también recibe las sucursales inactivas (lo usa la pantalla `/administracion`). Para los demás roles el parámetro se ignora.

Respuesta 200:

```json
{ "ok": true, "data": [ { "id_sucursal": 1, "nombre": "Tarantines Centro", "direccion": "San Salvador", "telefono": null, "activa": true, "cajas": 1 } ] }
```

---

#### POST /sucursales
Roles: Administrador
Descripción: crea una sucursal lista para operar. En la misma transacción crea su `Caja 1` y la numeración de `FACTURA` y `CCF` con serie `A001`.

Body (obligatorio: `nombre`):

```json
{ "nombre": "Tarantines Santa Tecla", "direccion": "Santa Tecla, La Libertad", "telefono": "2222-3333" }
```

`nombre`: entre 2 y 100 caracteres. `direccion`: opcional, máximo 250 caracteres. `telefono`: opcional, entre 7 y 20 caracteres (números, espacios, `+`, `-` o paréntesis).

Respuesta 201:

```json
{ "ok": true, "mensaje": "Sucursal creada con su Caja 1", "data": { "id_sucursal": 3, "nombre": "Tarantines Santa Tecla", "direccion": "Santa Tecla, La Libertad", "telefono": "2222-3333", "activa": true, "cajas": 1 } }
```

Errores:
- 400: datos inválidos.
- 409: ya existe una sucursal con ese nombre (sin distinguir mayúsculas).

---

#### PUT /sucursales/:id
Roles: Administrador
Descripción: edita el nombre, la dirección y el teléfono, y permite activar o desactivar la sucursal.

Body (obligatorio: `nombre`; `activa` es opcional, `true` o `false`):

```json
{ "nombre": "Tarantines Escalón", "direccion": "San Salvador", "telefono": null, "activa": false }
```

`direccion` y `telefono` se reemplazan por lo que se envíe; si no se envían, quedan vacíos.

Respuesta 200: `{ "ok": true, "mensaje": "Sucursal actualizada", "data": { ... } }`, con la misma forma que en `POST`.

Errores:
- 400: id o datos inválidos.
- 404: la sucursal no existe.
- 409: ya existe otra sucursal con ese nombre; la sucursal tiene un turno de caja abierto (al desactivarla); es la única sucursal activa (al desactivarla).

---

#### GET /roles
Roles: Administrador
Descripción: lista los roles disponibles.

Respuesta 200:

```json
{ "ok": true, "data": [ { "id_rol": 1, "nombre": "Administrador" }, { "id_rol": 2, "nombre": "Gerente" } ] }
```

---

#### GET /empleados
Roles: Administrador, Gerente
Descripción: lista empleados. Filtros opcionales: `?activo=true|false` y `?buscar=texto` (busca en nombres, apellidos y DUI).

Respuesta 200:

```json
{
  "ok": true,
  "data": [
    {
      "id_empleado": 1, "id_sucursal": 1, "sucursal": "Tarantines Centro",
      "nombres": "Ana", "apellidos": "López", "dui": "01234567-8",
      "nit": null, "numero_isss": null, "numero_afp": null,
      "cargo": "Barista-Cocinero", "salario_mensual": 400, "fecha_ingreso": "2026-11-13T00:00:00.000Z", "activo": true
    }
  ]
}
```

---

#### GET /empleados/:id
Roles: Administrador, Gerente
Respuesta 200: un objeto con la misma forma de arriba.
Errores: 400 (id no numérico), 404 (no existe).

---

#### POST /empleados
Roles: Administrador, Gerente

Body (obligatorios: `id_sucursal`, `nombres`, `apellidos`, `dui`, `cargo`, `salario_mensual`):

```json
{
  "id_sucursal": 1, "nombres": "Ana", "apellidos": "López", "dui": "01234567-8",
  "nit": "0614-010190-101-1", "numero_isss": "123456789", "numero_afp": "987654321",
  "cargo": "Barista-Cocinero", "salario_mensual": 400, "fecha_ingreso": "2026-11-13"
}
```

`nit`, `numero_isss`, `numero_afp` y `fecha_ingreso` son opcionales (la fecha por defecto es hoy). `salario_mensual` debe ser un número, no texto. El DUI debe tener el formato `00000000-0`.

Respuesta 201: el empleado creado.
Errores:
- 400: dato obligatorio faltante o con formato inválido; la sucursal no existe.
- 409: ya existe un empleado con ese DUI.

---

#### PUT /empleados/:id
Roles: Administrador, Gerente
Body: los mismos campos que POST, más `activo` (opcional, `true` o `false`). Si `activo` es `false`, el usuario del empleado también queda inactivo.
Respuesta 200: el empleado actualizado.
Errores: 400, 404, 409 (DUI repetido).

---

#### DELETE /empleados/:id
Roles: Administrador, Gerente
Descripción: baja lógica. No borra la fila: marca `activo = false` en el empleado y en su usuario.
Respuesta 200:

```json
{ "ok": true, "data": { "id_empleado": 4, "activo": false } }
```

Errores: 400 (id inválido, o intentas darte de baja a ti mismo), 404.

---

#### GET /usuarios
Roles: Administrador
Respuesta 200 (nunca incluye la contraseña):

```json
{
  "ok": true,
  "data": [
    { "id_usuario": 1, "nombre_usuario": "admin", "activo": true, "id_rol": 1, "rol": "Administrador",
      "id_empleado": 1, "nombres": "Administrador", "apellidos": "Sistema" }
  ]
}
```

---

#### POST /usuarios
Roles: Administrador

Body (todos obligatorios):

```json
{ "id_empleado": 2, "id_rol": 3, "nombre_usuario": "ana", "password": "clave123" }
```

`nombre_usuario`: mínimo 3 caracteres. `password`: mínimo 6 caracteres.
Respuesta 201: el usuario creado, con la misma forma que en la lista.
Errores:
- 400: datos inválidos; el empleado o el rol no existen.
- 409: el nombre de usuario ya existe, o ese empleado ya tiene un usuario.

---

#### PUT /usuarios/:id
Roles: Administrador
Descripción: cambia el rol, el estado y/o la contraseña. Se envía solo lo que cambia, y al menos un campo.

Body de ejemplo:

```json
{ "id_rol": 2, "activo": true, "password": "nuevaClave456" }
```

Respuesta 200: el usuario actualizado.
Errores:
- 400: ningún campo enviado; contraseña corta; el rol no existe; intentas desactivarte o cambiar tu propio rol.
- 404: el usuario no existe.

## -------------------------------------------------------------------------------------- ##


### 4.5 Inventario, productos y recetas

#### Categorías: `/categorias`

| Método y ruta | Roles | Descripción |
|---|---|---|
| `GET /categorias` | Token | Lista las categorías |
| `POST /categorias` | Administrador, Gerente | Body `{ "nombre": "Bebidas calientes" }`. 409 si el nombre ya existe |
| `PUT /categorias/:id` | Administrador, Gerente | Cambia el nombre. 404 o 409 |
| `DELETE /categorias/:id` | Administrador, Gerente | Borrado físico. Solo si la categoría no tiene productos; si los tiene responde 409 |

#### Insumos: `/insumos`

| Método y ruta | Roles | Descripción |
|---|---|---|
| `GET /insumos?activo=true\|false&buscar=texto` | Token | Lista insumos |
| `GET /insumos/:id` | Token | Un insumo. 404 si no existe |
| `POST /insumos` | Administrador, Gerente | Body `{ "nombre", "id_unidad", "costo_promedio"?, "stock_minimo"? }`. 409 si el nombre se repite; 400 si la unidad no existe |
| `PUT /insumos/:id` | Administrador, Gerente | Mismos campos y `activo` (booleano) |
| `DELETE /insumos/:id` | Administrador, Gerente | Baja lógica (`activo = false`) |

#### Productos: `/productos`

| Método y ruta | Roles | Descripción |
|---|---|---|
| `GET /productos?activo=&id_categoria=&buscar=` | Token | Lista productos con su categoría e `imagen_url` |
| `GET /productos/:id` | Token | Producto con su receta |
| `POST /productos` | Administrador, Gerente | Crea el producto y su receta en una transacción |
| `PUT /productos/:id` | Administrador, Gerente | Actualización parcial; si se envía `receta`, la reemplaza |
| `DELETE /productos/:id` | Administrador, Gerente | **Borrado físico** del producto y su receta. 409 si tiene ventas asociadas |
| `PUT /productos/:id/imagen` | Administrador, Gerente | `multipart/form-data`, campo `imagen` (JPG, PNG o WEBP, máximo 2 MB). Reemplaza la imagen anterior |
| `DELETE /productos/:id/imagen` | Administrador, Gerente | Quita la imagen |

Body de `POST /productos`:

```json
{
  "nombre": "Latte Grande",
  "id_categoria": 1,
  "tipo_producto": "ELABORADO",
  "precio_venta": 3.50,
  "receta": [
    { "id_insumo": 1, "cantidad": 18 },
    { "id_insumo": 2, "cantidad": 250 },
    { "id_insumo": 3, "cantidad": 1 }
  ]
}
```

Reglas: `tipo_producto` es `ELABORADO` o `REVENTA`; `precio_venta` es un número mayor o igual a 0 con IVA incluido; **todo producto debe tener al menos un insumo en su receta**. Respuesta 201: `{ "ok": true, "data": { ...producto, "receta": [...] } }`. Errores: 400 (validación, categoría o insumo inexistente), 409 (nombre repetido).

#### Inventario: `/inventario`

| Método y ruta | Roles | Descripción |
|---|---|---|
| `GET /inventario?id_sucursal=&id_insumo=&buscar=&bajo_stock=true` | Token | Existencias por sucursal e insumo, con `stock_minimo` y `stock_actual`. Con `bajo_stock=true` devuelve solo los insumos en o bajo el mínimo (alerta de stock mínimo) |
| `GET /inventario/movimientos?id_sucursal=&id_insumo=&tipo_movimiento=` | Token | Historial de movimientos (kardex) |
| `POST /inventario/movimientos` | Administrador, Gerente | Registra un movimiento manual |

Body de `POST /inventario/movimientos`:

```json
{ "id_sucursal": 1, "id_insumo": 2, "tipo_movimiento": "AJUSTE", "cantidad": -0.5, "referencia": "Merma" }
```

`tipo_movimiento` acepta `COMPRA` (cantidad positiva), `VENTA` (negativa), `AJUSTE` y `ANULACION`. `TRASLADO` solo se puede usar como filtro, porque lo registra el flujo de traslados. En una sola transacción, el movimiento bloquea la fila de `inventario_sucursal`, actualiza la existencia (la que validan las ventas) y registra el `movimiento_inventario`. Responde 400 si el movimiento deja el stock en negativo y 403 si un Gerente intenta ajustar otra sucursal.

> `stock_actual` en `GET /inventario` se calcula sumando `movimiento_inventario`; las ventas validan contra `inventario_sucursal`. Compras, ventas, anulaciones, traslados y movimientos manuales actualizan ambos, por lo que los dos valores coinciden.

#### Traslados entre sucursales: `/traslados`

Roles: Administrador, Gerente. El Gerente solo ve y opera pedidos de su sucursal.

| Método y ruta | Descripción |
|---|---|
| `GET /traslados?estado=&tipo=solicitados\|por_atender&id_sucursal=` | `solicitados`: pedidos que hizo mi sucursal (destino). `por_atender`: pedidos que le hicieron a mi sucursal (origen) |
| `POST /traslados` | Body `{ "id_sucursal_origen": 2, "nota": "...", "detalles": [{ "id_insumo": 1, "cantidad": 500 }] }`. El destino sale del token; el Administrador puede enviar `id_sucursal_destino`. De 1 a 100 insumos |
| `PATCH /traslados/:id/aprobar` | Lo hace la sucursal origen. Descuenta en origen, suma en destino y registra dos movimientos `TRASLADO`. 409 si no hay stock suficiente en origen |
| `PATCH /traslados/:id/rechazar` | Lo hace la sucursal origen. Body opcional `{ "motivo": "..." }` |
| `PATCH /traslados/:id/cancelar` | Lo hace la sucursal destino mientras el pedido siga `PENDIENTE` |

Estado del frontend: la pantalla `/inventario` (`InventarioPage.jsx`, pestaña **Traslados entre sucursales**, componente `PanelTraslados.jsx`) permite solicitar, aprobar, rechazar y cancelar traslados. La pestaña solo aparece para Administrador y Gerente.

### 4.6 Ventas y facturación

#### Clientes: `/clientes`

| Método y ruta | Roles | Descripción |
|---|---|---|
| `GET /clientes?buscar=&contribuyente=true\|false` | Token | Lista clientes |
| `POST /clientes` | Token | Body `{ "nombre", "nit"?, "nrc"?, "dui"?, "email"?, "giro"?, "direccion"?, "es_contribuyente"? }`. `nombre` es obligatorio; el `nrc` es obligatorio si `es_contribuyente` es `true` |

#### POST /ventas
Roles: Administrador, Gerente, Cajero
Descripción: registra una venta, descuenta el inventario según las recetas y asigna el correlativo del documento.

Body:

```json
{
  "id_sucursal": 1,
  "id_turno": 5,
  "id_cliente": null,
  "tipo_documento": "FACTURA",
  "descuento": 0,
  "nota": "Sin azúcar",
  "items": [ { "id_producto": 1, "cantidad": 2 } ],
  "pagos": [
    { "metodo_pago": "EFECTIVO", "monto": 5.00 },
    { "metodo_pago": "TARJETA", "monto": 2.00, "referencia": "VOUCHER-123" }
  ]
}
```

Reglas:
- `descuento` (en dólares) solo lo pueden aplicar Administrador y Gerente; si otro rol envía un descuento mayor a 0, responde 403.
- `nota` es opcional (nota para cocina, máximo 250 caracteres) y se guarda en la venta.
- El turno debe pertenecer al usuario que registra la venta.
- La suma de los `pagos` debe ser **exactamente igual** al total. En efectivo, el `monto` es lo que se cobra; el vuelto lo calcula la pantalla y no se registra en la caja.

Respuesta 201: `{ "ok": true, "data": { ...venta, "cliente", "vuelto", "detalles": [...], "pagos": [...] } }`. Como los pagos deben coincidir con el total, `vuelto` siempre es 0.

Errores:
- 400: datos inválidos o `nota` de más de 250 caracteres; turno no `ABIERTO` o de otra sucursal; CCF sin cliente o con cliente no contribuyente; producto inactivo o sin receta; descuento mayor al total; la suma de los pagos no coincide con el total; sucursal sin correlativo configurado.
- 403: un rol distinto de Administrador o Gerente envía un descuento.
- 404: turno, cliente o producto inexistente.
- 409: el turno pertenece a otro usuario; stock insuficiente de un insumo.

#### Flujo crítico: registro de una venta

Todo ocurre dentro de `withTransaction`. Si un paso falla, se hace `ROLLBACK` y no se guarda nada.

1. Bloquea el turno (`FOR UPDATE`) y verifica que esté `ABIERTO`, que pertenezca al usuario que vende y que la caja sea de la sucursal.
2. Verifica que el usuario esté activo y, si es CCF, que el cliente sea contribuyente.
3. Agrupa las cantidades por producto y, con la **receta** de cada uno, calcula el total de cada insumo requerido. Ejemplo: 2 "Latte Grande" consumen 36 g de café, 500 ml de leche, 2 vasos, 2 tapaderas y 2 viñetas.
4. Para cada insumo, en orden de `id_insumo` (para evitar bloqueos cruzados), bloquea la fila de `inventario_sucursal`, valida la existencia y la descuenta.
5. Calcula `total = suma de líneas - descuento`, `subtotal = total / 1.13` e `iva = total - subtotal`.
6. Valida que la suma de los pagos sea igual al total.
7. Bloquea el correlativo de la sucursal y del tipo de documento, y lo incrementa (numeración sin saltos ni duplicados).
8. Inserta `venta`, `venta_detalle`, un `movimiento_inventario` de tipo `VENTA` por insumo y un `venta_pago` por cada pago.

#### GET /ventas y GET /ventas/:id
Roles: Administrador, Gerente, Cajero
Filtros de `GET /ventas`: `?estado=EMITIDA|ANULADA&tipo_documento=FACTURA|CCF&fecha_desde=&fecha_hasta=&id_turno=&id_sucursal=`.
Alcance: el Cajero solo ve sus ventas; el Gerente, las de su sucursal; el Administrador, todas (y puede filtrar por `id_sucursal`). Una venta fuera del alcance responde 404.
`GET /ventas/:id` devuelve la cabecera con los datos del cliente y la sucursal, `detalles` y `pagos`.

#### PATCH /ventas/:id/anular
Roles: Administrador, Gerente
Descripción: cambia el estado a `ANULADA`, devuelve los insumos al inventario según la receta y registra movimientos `ANULACION`. El Gerente solo puede anular ventas de su sucursal; una venta de otra sucursal responde 404. 409 si la venta ya estaba anulada.

#### Factura y CCF en PDF (frontend)

El PDF se genera en el navegador con `@react-pdf/renderer` (`components/factura/FacturaPDF.jsx` y `generarPDF.js`) a partir de `GET /ventas/:id`. La página `/documento/:id` muestra la vista previa y permite descargarlo. El backend no genera archivos PDF.

### 4.7 Caja y turnos: `/turnos`

Roles: Administrador, Gerente, Cajero. Estas respuestas no usan la llave `data`.

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /turnos/cajas` | Cajas de sucursales activas (el Administrador ve todas; el resto, las de su sucursal) | `{ "cajas": [...] }` |
| `GET /turnos/actual` | Turno abierto del usuario autenticado | `{ "turno": {...} \| null }` |
| `POST /turnos/abrir` | Body `{ "id_caja": 1, "monto_apertura": 50.00 }` | 201 `{ ok, mensaje, turno }` |
| `GET /turnos/:id/cuadre` | Turno abierto: montos esperados por método. Turno cerrado: detalle guardado del cierre | `{ "turno", "detalle": [...] }` |
| `POST /turnos/:id/cerrar` | Body `{ "conteos": [{ "metodo_pago": "EFECTIVO", "monto_contado": 120.50 }, ...] }` | `{ ok, mensaje, turno, detalle }` |
| `GET /turnos?id_sucursal=` | Historial de los últimos 50 turnos cerrados con totales esperado, contado y diferencia | `{ "turnos": [...] }` |

Errores de apertura: 400 (datos inválidos), 403 (caja de otra sucursal, salvo Administrador), 404 (caja inexistente o sucursal inactiva), 409 (la caja ya tiene un turno abierto; también lo garantiza el índice único parcial).

#### Flujo crítico: cierre y cuadre de caja

1. Se abre una transacción `SERIALIZABLE` y se bloquea el turno, que debe estar `ABIERTO` y pertenecer al usuario autenticado (si no, 409).
2. El sistema calcula el **monto esperado** por método de pago sumando los `venta_pago` de las ventas `EMITIDA` del turno. Al efectivo se le suma el `monto_apertura`.
3. Por cada método (`EFECTIVO`, `TARJETA`, `BITCOIN`, `CHIVO`) se guarda una fila en `cierre_caja_detalle` con el monto esperado y el contado (0 si no se envió). La base calcula la `diferencia` (sobrante o faltante).
4. El turno pasa a `CERRADO` con `fecha_cierre`. Las ventas anuladas no cuentan en el cuadre.

### 4.8 Compras, proveedores y cuentas por pagar

Roles: Administrador, Gerente en todos los endpoints.

#### Proveedores: `/proveedores`

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /proveedores?buscar=&todos=true` | Lista los activos; con `todos=true` incluye los inactivos | `{ "proveedores": [...] }` |
| `GET /proveedores/:id` | Un proveedor | `{ "proveedor": {...} }` |
| `POST /proveedores` | Body `{ "nombre", "nit"?, "nrc"?, "telefono"?, "correo"? }`; se valida la longitud y el formato del correo | 201 `{ ok, mensaje, proveedor }` |
| `PUT /proveedores/:id` | Mismos campos y `activo` | `{ ok, mensaje, proveedor }` |
| `DELETE /proveedores/:id` | Baja lógica (`activo = false`) | `{ ok, mensaje, proveedor }` |

#### Compras: `/compras`

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /compras?pagina=1&limite=25&id_sucursal=` | Lista paginada (límite máximo 100). El Gerente solo ve su sucursal | `{ pagina, limite, total, compras }` |
| `GET /compras/:id` | Compra con `detalles` y su `cuenta_por_pagar` (con pagos), si existe | Objeto de la compra |
| `POST /compras` | Registra la factura de compra | 201 `{ ok, mensaje, compra, cuenta_por_pagar }` |

Body de `POST /compras`:

```json
{
  "id_proveedor": 1,
  "numero_documento": "F-000123",
  "fecha_compra": "2026-11-20",
  "condicion_pago": "CREDITO",
  "fecha_vencimiento": "2026-12-20",
  "iva": 13.00,
  "detalles": [ { "id_insumo": 1, "cantidad": 1000, "costo_unitario": 0.10 } ]
}
```

Errores: 400 (datos inválidos, insumo duplicado o inactivo, crédito sin fecha de vencimiento o con vencimiento anterior a la compra), 404 (proveedor o sucursal inexistente o inactivo), 409 (el número de documento ya existe para ese proveedor).

#### Flujo crítico: registro de una compra

En una transacción `SERIALIZABLE`:

1. Verifica que el proveedor y la sucursal estén activos, y bloquea los insumos.
2. Calcula `subtotal = suma(cantidad × costo_unitario)` y `total = subtotal + iva`.
3. Inserta `compra` y, por cada línea, `compra_detalle`.
4. **Suma la cantidad** a `inventario_sucursal` (crea la fila si no existía).
5. **Recalcula el costo promedio ponderado** del insumo: `(stock_anterior × costo_anterior + cantidad × costo_unitario) / (stock_anterior + cantidad)`.
6. Registra un `movimiento_inventario` de tipo `COMPRA`.
7. Si la compra es a `CREDITO`, crea la `cuenta_por_pagar` con `saldo = total` y estado `PENDIENTE`.

#### Cuentas por pagar: `/cuentasporpagar`

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /cuentasporpagar?estado=PENDIENTE\|PARCIAL\|PAGADA` | Sin filtro devuelve las `PENDIENTE` y `PARCIAL`, ordenadas por vencimiento | `{ "cuentas": [...] }` |
| `POST /cuentasporpagar/:id/pagos` | Body `{ "monto": 50.00, "metodo_pago": "TRANSFERENCIA" }` | 201 `{ ok, mensaje, pago, cuenta_por_pagar }` |

Al registrar un abono se bloquea la cuenta, se valida que el monto no supere el saldo (si lo supera, 409), se inserta en `pago_proveedor` y la cuenta pasa a `PARCIAL` o `PAGADA` cuando el saldo llega a 0.

### 4.9 Planilla, parámetros legales y tramos de renta

Roles: Administrador, Gerente (la modificación de parámetros legales es solo para Administrador).

| Método y ruta | Descripción |
|---|---|
| `GET /planillas?anio=&mes=&estado=` | Lista planillas con número de empleados y total neto |
| `GET /planillas/:id` | `{ planilla, detalle, totales }` |
| `POST /planillas/generar` | Genera la planilla quincenal de la sucursal del token |
| `PATCH /planillas/:id/aprobar` | `BORRADOR` → `APROBADA` |
| `PATCH /planillas/:id/pagar` | `APROBADA` → `PAGADA` |
| `DELETE /planillas/:id` | Borra la planilla solo si está en `BORRADOR` (se puede rehacer, por ejemplo, después de corregir un salario) |
| `GET /parametros-legales` | Lista ISSS, AFP, tope del ISSS e IVA |
| `PUT /parametros-legales/:clave` | Body `{ "valor": 0.03, "vigente_desde"?: "2026-01-01" }`. Los porcentajes se escriben en decimal (≤ 1). Solo afecta a las planillas que se generen después |
| `GET /tramos-renta` | Tabla de retención de renta |

Body de `POST /planillas/generar`:

```json
{ "anio": 2026, "mes": 11, "quincena": 2, "ajustes": [ { "id_empleado": 3, "otros_ingresos": 25.00, "otras_deducciones": 0 } ] }
```

Errores: 400 (datos inválidos, sin empleados activos, ajuste de un empleado fuera de la planilla, deducciones mayores al salario), 409 (ya existe una planilla para esa sucursal y quincena). Los cambios de estado responden 409 si la planilla no está en el estado esperado.

#### Flujo crítico: cálculo de la planilla quincenal

Se ejecuta en una transacción. Todos los cálculos se hacen **en centavos (enteros)** para evitar errores de redondeo de JavaScript.

1. La quincena 1 va del día 1 al 15; la quincena 2, del 16 al último día del mes.
2. Se toman los empleados activos de la sucursal con `fecha_ingreso` anterior o igual al fin de la quincena.
3. Por empleado:
   - `salario_quincenal = salario_mensual / 2`; `bruto = salario_quincenal + otros_ingresos`.
   - **ISSS** = `ISSS_PORCENTAJE` (3 %) sobre el bruto, con base máxima `ISSS_TOPE_MENSUAL / 2`.
   - **AFP** = `AFP_PORCENTAJE` (7.25 %) sobre el bruto.
   - **Renta**: base = `bruto - ISSS - AFP`; se busca el tramo QUINCENAL donde cae la base y se aplica `cuota_fija + (base - sobre_exceso) × porcentaje_exceso`.
   - `neto = bruto - ISSS - AFP - renta - otras_deducciones`.
4. Los parámetros y tramos se leen de la base de datos (`parametro_legal` y `tramo_renta`), no están escritos en el código.

Tramos de renta quincenal cargados en la semilla:

| Tramo | Desde | Hasta | % sobre exceso | Sobre exceso de | Cuota fija |
|---|---|---|---|---|---|
| 1 | 0.01 | 275.00 | 0 % | 0.00 | 0.00 |
| 2 | 275.01 | 447.62 | 10 % | 275.00 | 8.83 |
| 3 | 447.63 | 1,019.05 | 20 % | 447.62 | 30.00 |
| 4 | 1,019.06 | En adelante | 30 % | 1,019.05 | 144.28 |

Estado del frontend: la pantalla `/personal` (`PersonalPage.jsx`, pestaña **Planillas**) genera la planilla, muestra el detalle y permite aprobarla, marcarla como pagada o eliminar el borrador.

---

## 5. Configuración, ejecución local y estado de pruebas

### 5.1 Requisitos

- Docker Desktop (para PostgreSQL y, si se desea, el backend).
- Node.js (versión mínima: 18) LTS y npm.
- Git.

### 5.2 Variables de entorno

**Backend:** archivo `.env` en la **raíz** del proyecto (copia de `.env.example`). `config/env.js` lo carga sin importar desde qué carpeta se ejecute.

| Variable | Valor de ejemplo | Uso |
|---|---|---|
| `DB_HOST` | `localhost` | Host de PostgreSQL. Si el backend corre en Docker, `docker-compose.yml` lo reemplaza por `db` |
| `DB_PORT` | `5433` | Puerto publicado por el contenedor (5433 para no chocar con un PostgreSQL local en 5432). Si el backend corre en Docker, `docker-compose.yml` lo reemplaza por `5432` |
| `DB_ADMIN_USER` | `postgres` | Superusuario; solo lo usa `db:setup` |
| `DB_ADMIN_PASSWORD` | (ver `.env.example`) | Clave del superusuario; también la usa `docker-compose.yml` |
| `DB_NAME` | `origenes_sv` | Base de datos del proyecto |
| `DB_USER` | `origenes_app` | Usuario de la aplicación (lo crea `db:setup`) |
| `DB_PASSWORD` | (ver `.env.example`) | Clave del usuario de la aplicación |
| `PORT` | `3000` | Puerto de la API |
| `JWT_SECRET` | Texto largo y aleatorio | Firma de los tokens. **Debe cambiarse fuera del entorno local** |
| `ADMIN_PASSWORD` | Opcional | Clave del usuario `admin` que crea `db:admin` (por defecto `admin123`) |

**Frontend:** archivo `frontend/.env` (copia de `frontend/.env.example`).

| Variable | Valor de ejemplo | Uso |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | URL base de la API; debe terminar en `/api` |

`frontend/.env.example` trae `VITE_API_URL=/api`. Ese valor sirve cuando el frontend compilado se publica en el mismo servidor que redirige `/api` y `/uploads` al backend. Para desarrollo local con `npm run dev`, cámbialo a `http://localhost:3000/api` en `frontend/.env`, porque Vite no tiene configurada esa redirección.

### 5.3 Ejecución local

`docker compose up -d` levanta **dos** contenedores: `origenes-postgres` (base de datos, puerto 5433) y `origenes-backend` (API, puerto 3000). Hay dos formas de trabajar; elige solo una, porque las dos usan el puerto 3000.

**Opción A: backend con Node (recomendada para desarrollar)**

```bash
# 1. Variables de entorno (en la raíz)
copy .env.example .env                 # Mac/Linux: cp .env.example .env
copy frontend\.env.example frontend\.env
# En frontend\.env cambia VITE_API_URL a http://localhost:3000/api

# 2. Base de datos (solo el servicio db)
docker compose up -d db                # contenedor origenes-postgres en el puerto 5433

# 3. Backend
cd backend
npm install
npm run db:setup                       # crea usuario, base, tablas y datos semilla
npm run db:admin                       # crea el usuario admin
npm run dev                            # API en http://localhost:3000 (node --watch)

# 4. Frontend (en otra terminal)
cd frontend
npm install
npm run dev                            # http://localhost:5173
```

**Opción B: backend en Docker**

```bash
# 1. Variables de entorno: igual que en la opción A

# 2. Base de datos y backend
docker compose up -d --build           # origenes-postgres (5433) y origenes-backend (3000)
docker compose exec backend npm run db:setup   # solo la primera vez
docker compose exec backend npm run db:admin   # solo la primera vez

# 3. Frontend: igual que el paso 4 de la opción A
```

En la opción B, el backend no recarga los cambios del código: después de modificar algo en `backend/`, vuelve a ejecutar `docker compose up -d --build backend`.

Scripts disponibles:

| Carpeta | Script | Acción |
|---|---|---|
| `backend` | `npm run dev` | API con recarga automática (`node --watch`) |
| `backend` | `npm start` | API sin recarga |
| `backend` | `npm run db:setup` | Crea la base y ejecuta `01_schema.sql` y `02_datos_semilla.sql` |
| `backend` | `npm run db:reset` | Borra y vuelve a crear la base |
| `backend` | `npm run db:admin` | Crea el empleado y el usuario `admin` (no duplica si ya existe) |
| `frontend` | `npm run dev` / `build` / `preview` | Desarrollo, compilación y vista previa de producción |

Verificación: `GET http://localhost:3000/api/health` debe responder `{ "ok": true, "baseDatos": "origenes_sv", "productos": ... }`. La solución de problemas comunes se encuentra al final de este documento.


### 5.4 Estado de pruebas y QA

| Tipo de prueba | Estado |
|---|---|
| Pruebas unitarias o de integración automatizadas | **Pendiente.**  |
| Colección de Postman (`postman/origenes_sv.postman_collection.json`) | **Parcial.** Solo contiene el health check |
| Validación de entradas en el backend | **Implementada** en todos los módulos (tipos, rangos, formatos, longitudes) y reforzada con restricciones `CHECK`, `UNIQUE` y llaves foráneas en la base |
| Integridad transaccional | **Implementada** en ventas, anulación de ventas, compras, abonos a proveedores, cierre de caja, traslados, productos con receta y planillas |
| Concurrencia | **Implementada** con bloqueos `FOR UPDATE`, transacciones `SERIALIZABLE` (compras, abonos, cierre de caja) e índice único parcial (un turno abierto por caja) |
| Pruebas manuales de extremo a extremo | **Pendiente.** |

---

## 6. Estado de implementación

Versión 1.0


## 7. Errores frecuentes

| Error | Causa probable |
|---|---|
| `ECONNREFUSED` o timeout | El contenedor está apagado (`docker compose up -d`) o Docker Desktop no está abierto |
| `port is already allocated` | Otro programa usa el 5433. Cambia `DB_PORT` en tu `.env` (por ejemplo a 5434) y repite `docker compose up -d` |
| `Clave incorrecta` en `db:setup` | `DB_ADMIN_PASSWORD` del `.env` no coincide con la del contenedor. Si la cambiaste después de crearlo, borra el volumen con `docker compose down -v` y levanta de nuevo |
| `password authentication failed for user "origenes_app"` | Cambiaste `DB_PASSWORD` después de crear el usuario; corre `npm run db:setup` otra vez para sincronizarla |
| `La base ya tiene las tablas` | Usa `npm run db:reset` |
| `Faltan DB_ADMIN_PASSWORD o DB_PASSWORD` | No existe el `.env` en la raíz del proyecto |
| `relation "xxx" does not exist` | Nombre de tabla mal escrito (recuerda el snake_case en minúsculas) o no se corrió `db:setup` |
| `EADDRINUSE` en el puerto 3000 al ejecutar `npm run dev` en `backend` | El contenedor `origenes-backend` ya ocupa el puerto. Detenlo con `docker compose stop backend` o usa la opción B de la sección 5.3 |
| El frontend no puede iniciar sesión ni cargar datos en `npm run dev` | `VITE_API_URL` en `frontend/.env` vale `/api`. Cámbialo a `http://localhost:3000/api` y reinicia `npm run dev` |



