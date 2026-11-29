# Manual de Usuario — Sistema ERP/POS Tarantines

| | |
|---|---|
| **Sistema** | ERP/POS para restaurante (punto de venta, inventario por recetas, caja, compras y planilla) |
| **Versión del documento** | 1.0 |
| **Rama de trabajo** | `feature/documentacion` |
| **Público** | Personal operativo y administrativo del restaurante |
| **Equipo** | [COMPLETAR: nombres de los integrantes] |
| **Fecha** | [COMPLETAR] |

![Pantalla de inicio de sesión de Tarantines](img/manual/00-portada-login.png)

---

## Índice

1. [Introducción](#1-introducción)
2. [Requisitos de acceso e inicio de sesión](#2-requisitos-de-acceso-e-inicio-de-sesión)
3. [Roles y permisos del sistema](#3-roles-y-permisos-del-sistema)
4. [Guía paso a paso por módulo](#4-guía-paso-a-paso-por-módulo)
   - [4.1 Elementos comunes de la interfaz](#41-elementos-comunes-de-la-interfaz)
   - [4.2 Resumen](#42-resumen)
   - [4.3 Caja (turnos)](#43-caja-turnos)
   - [4.4 Catálogo (punto de venta)](#44-catálogo-punto-de-venta)
   - [4.5 Checkout (cobro y facturación)](#45-checkout-cobro-y-facturación)
   - [4.6 Documento emitido (factura / CCF en PDF)](#46-documento-emitido-factura--ccf-en-pdf)
   - [4.7 Ventas (historial y anulaciones)](#47-ventas-historial-y-anulaciones)
   - [4.8 Inventario](#48-inventario)
   - [4.9 Compras y proveedores](#49-compras-y-proveedores)
   - [4.10 Personal y planilla](#410-personal-y-planilla)
5. [Preguntas frecuentes y solución de problemas](#5-preguntas-frecuentes-faq-y-solución-de-problemas)
6. [Glosario de términos](#6-glosario-de-términos)

---

## 1. Introducción

### 1.1 Propósito del sistema

Tarantines es un sistema web que concentra en un solo lugar la operación diaria del restaurante:

- **Vender**: cobrar pedidos en el punto de venta con uno o varios métodos de pago (efectivo, tarjeta, Bitcoin y Chivo Wallet) y emitir *Factura de Consumidor Final* o *Comprobante de Crédito Fiscal (CCF)*.
- **Controlar la caja**: abrir un turno con un fondo inicial y cerrarlo con el conteo (arqueo) por método de pago.
- **Controlar el inventario por recetas**: cada producto vendido descuenta automáticamente los insumos de su receta en la sucursal.
- **Abastecerse**: registrar compras a proveedores, que suman existencias y, si son al crédito, generan cuentas por pagar.
- **Administrar al personal**: empleados, usuarios del sistema y planilla quincenal con ISSS, AFP y renta calculados automáticamente.

### 1.2 Alcance

Este manual describe **solo las pantallas y funciones que existen en la versión actual de la aplicación**. Cuando una función está incompleta o usa datos de demostración, se indica con un bloque **Nota**.

### 1.3 Público objetivo

| Perfil | Qué encontrará en este manual |
|---|---|
| Cajeros | Apertura y cierre de turno, cobro de pedidos, historial de sus ventas |
| Barista / Cocina | Consulta de inventario, existencias, movimientos y alertas de stock |
| Gerentes de sucursal | Todo lo anterior, más compras, proveedores, traslados, anulaciones, personal y planilla de su sucursal |
| Administradores | Acceso total, incluidos los usuarios, los roles y los parámetros legales |

### 1.4 Convenciones de este manual

- Los nombres de botones, pestañas y campos aparecen en **negrita**, tal como se ven en pantalla.
- Un asterisco (*) junto a un campo indica que es obligatorio.
- `> **Nota:**` aclara algo útil. `> **Importante:**` señala una regla que, si no se cumple, impide continuar o tiene efectos que no se pueden deshacer.
- Todos los montos están en dólares (USD) y los precios de venta **incluyen IVA (13 %)**.

---

## 2. Requisitos de acceso e inicio de sesión

### 2.1 Requisitos

| Requisito | Detalle |
|---|---|
| Navegador | Un navegador moderno: Chrome, Edge o Firefox actualizados |
| Dirección del sistema | En el entorno local de pruebas: `http://localhost:5173` [COMPLETAR si se publica en otra dirección] |
| Cuenta | Un usuario y una contraseña creados por un Administrador |
| Conexión | El servidor del sistema (backend) y la base de datos deben estar en ejecución |

### 2.2 Iniciar sesión

1. Abra la dirección del sistema en el navegador. Si no tiene una sesión activa, se mostrará la pantalla **Iniciar sesión**.
2. Escriba su **Usuario**.
3. Escriba su **Contraseña**. Puede presionar el ícono del ojo para mostrarla u ocultarla.
4. Presione **Entrar**. Mientras se valida, el botón muestra *Entrando…*.
5. El sistema lo lleva a la pantalla inicial de su rol:
   - Administrador, Gerente y Cajero: **Catálogo**.
   - Barista-Cocinero: **Inventario**.

![Formulario de inicio de sesión con usuario y contraseña](img/manual/01-login.png)

**Mensajes posibles:**

| Mensaje | Causa | Qué hacer |
|---|---|---|
| *Escribe tu usuario y tu contraseña.* | Uno de los campos está vacío | Complete ambos campos |
| *Usuario o contraseña incorrectos* | Los datos no coinciden | Revise mayúsculas y minúsculas, y vuelva a intentarlo |
| *El usuario está inactivo* | Un Administrador desactivó la cuenta | Solicite al Administrador que la reactive |

> **Nota:** si intentó abrir una página concreta sin haber iniciado sesión, el sistema lo regresa a esa página después de entrar.

### 2.3 Credenciales de prueba

La base de datos de pruebas incluye **un solo usuario inicial**, que se crea con el comando de instalación `npm run db:admin`:

| Usuario | Contraseña | Rol | Sucursal |
|---|---|---|---|
| `admin` | `admin123` (valor por defecto) | Administrador | La primera sucursal registrada (*Orígenes Centro*) |

> **Importante:** la contraseña puede ser otra si quien instaló el sistema definió la variable `ADMIN_PASSWORD`. Cambie esta credencial antes de usar el sistema con datos reales.

Los demás usuarios (Gerente, Cajero, Barista-Cocinero) **no vienen precargados**. El Administrador los crea en **Personal → Usuarios y roles** (ver [4.10.4](#4104-usuarios-y-roles-solo-administrador)).

[COMPLETAR: si el equipo crea usuarios de demostración para la defensa, listarlos aquí.]

### 2.4 Cerrar sesión

1. En la esquina superior derecha, junto a su nombre y su rol, presione el ícono **Cerrar sesión** (flecha de salida).
2. El sistema borra la sesión del navegador y vuelve a la pantalla de inicio de sesión.

> **Importante:** si comparte el equipo con otras personas, cierre sesión siempre al terminar su jornada. Las ventas y los turnos quedan registrados a nombre del usuario que tiene la sesión abierta.

### 2.5 Duración de la sesión

La sesión dura **8 horas** desde que inicia. Pasado ese tiempo, las pantallas dejan de cargar datos y muestran el mensaje *Token invalido o vencido*. Cierre sesión y vuelva a entrar.

### 2.6 Recuperación de contraseña

El sistema **no tiene la opción "¿Olvidó su contraseña?"**, y la pantalla **Usuarios y roles** tampoco permite cambiar una contraseña. Si olvidó la suya, comuníquese con el Administrador del sistema.

[COMPLETAR: procedimiento interno que el equipo defina para restablecer contraseñas.]

---

## 3. Roles y permisos del sistema

El sistema tiene cuatro roles. El menú lateral **solo muestra los módulos que su rol puede abrir**. Si alguien escribe a mano la dirección de una página que no le corresponde, el sistema lo devuelve a su pantalla inicial. Además, el servidor vuelve a validar cada operación: si un rol no tiene permiso, responde *No tienes permiso para realizar esta accion*.

### 3.1 Acceso a módulos

| Módulo | Administrador | Gerente | Cajero | Barista-Cocinero |
|---|:---:|:---:|:---:|:---:|
| Resumen | ✅ | ✅ | — | — |
| Caja | ✅ | ✅ | ✅ | — |
| Catálogo y Checkout | ✅ | ✅ | ✅ | — |
| Documento (factura en PDF) | ✅ | ✅ | ✅ | — |
| Ventas | ✅ | ✅ | ✅ | — |
| Inventario | ✅ | ✅ | — | ✅ (solo consulta) |
| Compras | ✅ | ✅ | — | — |
| Personal | ✅ | ✅ | — | — |
| Alertas de stock (campana) | ✅ | ✅ | — | ✅ |

### 3.2 Qué puede ver o editar cada rol

| Acción | Administrador | Gerente | Cajero | Barista-Cocinero |
|---|---|---|---|---|
| Abrir y cerrar turno de caja | Cualquier sucursal | Su sucursal | Su sucursal | — |
| Cobrar ventas | ✅ | ✅ | ✅ | — |
| Aplicar descuento en el cobro | ✅ | ✅ | — | — |
| Ver historial de ventas | Todas las sucursales (con filtro) | Ventas de su sucursal | Solo sus propias ventas | — |
| Anular ventas | ✅ | ✅ (su sucursal) | — | — |
| Ver indicadores del Resumen | Todas las sucursales o una | Ventas de su sucursal | — | — |
| Crear, editar y eliminar productos y recetas | ✅ | ✅ | — | — |
| Crear y eliminar categorías | ✅ | ✅ | — | Solo consulta |
| Consultar existencias y movimientos | ✅ | ✅ | — | ✅ |
| Traslados entre sucursales | Todas | Su sucursal | — | — |
| Registrar compras | Cualquier sucursal | Su sucursal | — | — |
| Proveedores y cuentas por pagar | ✅ | ✅ (su sucursal) | — | — |
| Registrar insumos nuevos (desde Compras) | ✅ | ✅ | — | — |
| Empleados | Todas las sucursales | Su sucursal | — | — |
| Generar, aprobar y pagar planillas | ✅ | ✅ (su sucursal) | — | — |
| Parámetros legales (ISSS, AFP, IVA) | Consultar y modificar | Solo consulta | — | — |
| Usuarios y roles | ✅ | — | — | — |

> **Nota:** en la base de datos el rol de cocina se llama **Barista-Cocinero**. Al registrar un empleado, el campo **Cargo** ofrece *Administrador, Gerente, Barista* y *Cocinero*. El cargo es solo un dato del empleado; lo que define los permisos es el **rol del usuario**.

---

## 4. Guía paso a paso por módulo

### 4.1 Elementos comunes de la interfaz

![Distribución general: menú lateral, encabezado y área de trabajo](img/manual/02-layout-general.png)

| Elemento | Ubicación | Función |
|---|---|---|
| **Menú lateral** | Izquierda | Muestra el logotipo y los accesos a los módulos permitidos. El módulo activo aparece resaltado |
| **Botón de menú** (☰) | Encabezado, izquierda | Muestra u oculta el menú lateral |
| **Campana de alertas** | Encabezado, derecha | Muestra los insumos que llegaron a su stock mínimo o están por debajo. Un globo rojo indica la cantidad. Solo la ven los roles con acceso a Inventario |
| **Nombre y rol** | Encabezado, derecha | Identifica al usuario con sesión activa |
| **Cerrar sesión** | Encabezado, derecha | Termina la sesión |
| **Actualizar** | En casi todos los módulos | Vuelve a consultar los datos del servidor |

**Uso de la campana de alertas:**

1. Presione la **campana**. Se despliega el panel **Alertas de stock**.
2. Cada alerta muestra el insumo, la sucursal, la cantidad **Disponible** y el **Mínimo**.
3. Presione el ícono de recarga del panel para actualizar la lista.
4. Si no hay alertas, verá *No hay insumos en nivel mínimo o por debajo.*

---

### 4.2 Resumen

**Roles:** Administrador, Gerente.

**Objetivo:** ofrecer un tablero con los indicadores del día y los insumos que requieren atención.

![Resumen general con indicadores, gráfico de 7 días y alertas](img/manual/03-resumen.png)

**Flujo:**

1. Abra **Resumen** en el menú lateral.
2. (Opcional) En **Sucursal**, elija una sucursal o deje *Todas las sucursales*.
3. Revise las tarjetas de indicadores:

| Indicador | Qué muestra |
|---|---|
| **Ventas del día** | Total vendido hoy (ventas emitidas, IVA incluido) |
| **Transacciones** | Número de ventas emitidas hoy |
| **Productos activos** | Productos activos en el catálogo general |
| **Alertas de stock** | Existencias en el mínimo o por debajo |
| **Ticket promedio** | Importe promedio por venta de hoy |
| **Ventas de los últimos 7 días** | Total acumulado del período, con gráfico por día |

4. En **Alertas de inventario** verá los insumos más críticos. **Ver inventario** abre el módulo de Inventario.
5. En **Ventas recientes** verá las 5 últimas ventas emitidas. **Ver ventas** abre el historial.
6. **Accesos rápidos**: **Gestionar inventario** e **Ir al catálogo**.
7. Presione **Actualizar** para recargar los datos.

> **Nota (Gerente):** el selector de sucursal solo cambia las **existencias** consultadas. Los indicadores de ventas siempre se limitan a la sucursal asignada a su usuario.

> **Nota:** las ventas anuladas no se cuentan en ningún indicador.

---

### 4.3 Caja (turnos)

**Roles:** Administrador, Gerente, Cajero.

**Objetivo:** controlar el dinero de cada caja mediante turnos. Un turno se **abre** con un fondo inicial, acumula las ventas cobradas y se **cierra** con el conteo por método de pago (arqueo).

> **Importante:** **no se puede cobrar ninguna venta sin un turno de caja abierto a su nombre.** Abra su turno al inicio de la jornada.

El módulo tiene dos pestañas: **Turno actual** e **Historial de cierres**. La pestaña **Turno actual** muestra la pantalla de *Apertura de turno* si usted no tiene un turno abierto, o la de *Cierre de caja* si ya tiene uno.

#### 4.3.1 Abrir un turno

![Apertura de turno: datos del turno y estado de la caja](img/manual/04-caja-apertura.png)

1. Abra **Caja** en el menú lateral. Se muestra **Apertura de turno**.
2. En **Datos del turno**:
   1. **Selección de sucursal**: el Administrador puede elegirla; para los demás roles aparece fija la sucursal de su usuario.
   2. Elija la **caja** (por ejemplo, *Caja 1*).
   3. Verifique la **Fecha y hora de apertura** (se llena automáticamente).
   4. Escriba el **Monto inicial en efectivo** (fondo de caja). Puede ser $0.00.
   5. (Opcional) Escriba una **Nota**.
3. Revise el panel **Estado de la caja**, que muestra la información del **Último turno** (cierre, efectivo final y diferencia).
4. Presione **Abrir turno**. Verá *Turno de caja abierto exitosamente* y la pantalla cambia a **Cierre de caja**.

**Validaciones y mensajes:**

| Mensaje | Causa |
|---|---|
| *Selecciona una caja para abrir el turno.* | No eligió una caja |
| *Ingresa un monto inicial válido mayor o igual a $0.00.* | El monto está vacío o es negativo |
| *Ya existe un turno abierto para esta caja* | Otra persona tiene abierta esa caja. **Solo puede haber un turno abierto por caja** |
| *No tienes permiso para abrir cajas en otra sucursal* | Gerente o Cajero intentando abrir una caja de otra sucursal |
| *Sin cajas disponibles* | La sucursal no tiene cajas registradas o está inactiva |

> **Nota:** la **Nota** de apertura y las **Observaciones** del cierre se guardan **solo en el navegador del equipo donde se escribieron**. No se envían al servidor, por lo que no aparecen si consulta el historial desde otra computadora o después de limpiar los datos del navegador.

#### 4.3.2 Cerrar un turno (arqueo)

![Cierre de caja: conteo por método de pago y resumen del cierre](img/manual/05-caja-cierre.png)

1. Con su turno abierto, entre a **Caja → Turno actual**. Se muestra **Cierre de caja**.
2. En **Conteo por método de pago**, la tabla muestra, para *Efectivo, Tarjeta, Bitcoin* y *Chivo Wallet*:
   - **Esperado**: lo que el sistema calcula según el fondo inicial y las ventas del turno.
   - **Contado**: el campo donde usted escribe lo que realmente contó.
   - **Diferencia**: *Contado − Esperado*, calculada al instante.
3. Escriba el monto **Contado** de **los cuatro métodos**. Si un método no tuvo movimientos, escriba `0`.
4. Revise el **Resumen del cierre**: *Fondo inicial*, *Ventas del turno*, *TOTAL* esperado, *Total contado* y *Diferencia*.
5. (Opcional) Escriba **Observaciones**, por ejemplo para justificar un faltante.
6. Presione **Cerrar turno**. Verá *Turno #N cerrado correctamente.*

**Validaciones y mensajes:**

| Mensaje | Causa |
|---|---|
| *Ingresa el monto contado para Efectivo* (o el método que corresponda) | Dejó un conteo vacío o escribió un valor negativo |
| *El turno ya fue cerrado, no existe o pertenece a otro usuario* | **Solo el usuario que abrió el turno puede cerrarlo**, o el turno ya se cerró |

> **Importante:** el cierre no se puede deshacer. Verifique los conteos antes de confirmar.

#### 4.3.3 Historial de cierres

![Historial de cierres con lista de turnos y detalle del arqueo](img/manual/06-caja-historial.png)

1. Presione la pestaña **Historial de cierres**.
2. (Administrador) Filtre por sucursal o deje *Todas las sucursales*.
3. Filtre por resultado: **Todos**, **Cuadrados** (sin diferencia) o **Con diferencia**.
4. Seleccione un turno de la lista (*Turno / Fecha*, *Caja y cajero*, *Esperado*, *Contado*, *Diferencia*).
5. A la derecha verá el detalle: *Fondo inicial*, *Desglose por método*, *Total esperado*, *Contado*, *Diferencia* y *Observaciones del cajero*.

---

### 4.4 Catálogo (punto de venta)

**Roles:** Administrador, Gerente, Cajero.

**Objetivo:** armar el pedido del cliente.

![Catálogo de productos con buscador, categorías y carrito](img/manual/07-catalogo.png)

**Flujo:**

1. Abra **Catálogo** en el menú lateral.
2. Busque productos con **Buscar producto** o filtre con los botones de categoría (**Todo**, *Bebidas calientes*, *Bebidas frías*, etc.).
3. **Haga clic en la tarjeta de un producto** para agregarlo al carrito. Cada clic suma una unidad, y un globo sobre la tarjeta indica cuántas lleva.
4. En el panel **Carrito** (derecha):
   - Use **+** y **−** para cambiar la cantidad.
   - Use el ícono de **papelera** para quitar el producto.
   - (Opcional) Escriba una **Nota para cocina** (alergias, preferencias, etc.).
5. Revise los totales al pie del carrito: **Subtotal**, **IVA (13% incl.)** y **TOTAL**.
6. Presione **Cobrar** para pasar al checkout. El botón se activa cuando hay al menos un producto.

> **Nota (Administrador y Gerente):** cada tarjeta tiene un ícono de **lápiz** que abre ese producto en **Inventario** para editarlo.

> **Nota:** si el servidor no tiene productos activos o no responde, el catálogo muestra **productos de demostración** con un aviso amarillo. **Esos productos no se pueden cobrar**: primero hay que registrarlos en Inventario.

> **Nota:** el carrito y la nota para cocina se conservan mientras usted navega entre los módulos (por ejemplo, para ir a **Caja** a abrir su turno). Se vacían cuando termina una venta y presiona **Nueva venta**.

> **Importante:** el carrito **se pierde si recarga la página (F5) o cierra la pestaña** del navegador.

---

### 4.5 Checkout (cobro y facturación)

**Roles:** Administrador, Gerente, Cajero.

**Objetivo:** registrar el cobro, emitir el documento tributario y descontar el inventario.

![Checkout: resumen de orden, datos de facturación y método de pago](img/manual/08-checkout.png)

La pantalla tiene tres columnas: **Resumen de orden**, **Datos de facturación** y **Método de pago**.

#### 4.5.1 Verificar turno y sucursal

Al entrar, el sistema verifica su turno de caja:

- Si tiene un turno abierto, verá *Turno #N abierto · Caja 1*, y la sucursal queda fija en la del turno.
- Si no tiene turno, verá el aviso rojo *No tienes un turno de caja abierto. Abre tu turno antes de cobrar.* y el botón **Procesar pago** queda desactivado. Vaya a **Caja** y abra su turno (ver [4.3.1](#431-abrir-un-turno)).

El campo **Empleado** muestra su código de empleado.

#### 4.5.2 Elegir el tipo de documento y los datos del cliente

1. En **Tipo de documento**, elija:
   - **Consumidor final** (Factura): los datos del cliente son opcionales.
   - **Crédito fiscal** (CCF): para clientes contribuyentes. Los datos fiscales son obligatorios.
2. Si el cliente ya existe, use **Buscar cliente por nombre o ID** y selecciónelo. Sus datos se llenan solos y no se pueden editar.
3. Si es un cliente nuevo, complete los campos:

| Campo | Consumidor final | Crédito fiscal |
|---|---|---|
| Nombre del cliente / razón social | Opcional (obligatorio si llena otro dato) | **Obligatorio** |
| Email | Opcional | Opcional |
| Documento de identidad | DUI **o** NIT, opcional | — |
| NIT | — | **Obligatorio** (14 dígitos) |
| NRC | — | **Obligatorio** (6 a 8 dígitos) |
| DUI | — | Opcional |
| Giro | — | **Obligatorio** |
| Dirección | — | **Obligatoria** |

> **Nota:** si escribe datos de un cliente nuevo, el sistema **crea su perfil automáticamente** al procesar el pago, para que quede disponible en futuras ventas.

> **Importante:** para emitir un CCF el cliente debe estar registrado como **contribuyente**. Un cliente existente que se registró como consumidor final no sirve para CCF. En ese caso aparece *Para emitir un CCF el cliente debe estar registrado como contribuyente*.

#### 4.5.3 Registrar uno o varios pagos (pago mixto)

1. En **Método de pago**, presione **Agregar método de pago**.
2. En la ventana emergente, elija el método: **Efectivo**, **Tarjeta**, **Bitcoin** o **Chivo Wallet**. Cada método se puede usar **una sola vez** por venta; los ya agregados aparecen desactivados y se editan desde la lista.
3. El **monto** se llena con lo que falta por cobrar. Puede reducirlo para combinar varios métodos.
4. Complete los datos del método:

| Método | Datos requeridos | Validaciones principales |
|---|---|---|
| **Efectivo** | Efectivo recibido del cliente (vacío = pago exacto) | Si recibe más, el sistema calcula el **vuelto**. Si recibe menos, avisa *El efectivo recibido no alcanza* |
| **Tarjeta** | Tipo (Crédito o Débito), número, titular, vencimiento MM/AA, autorización o voucher, CVV | Solo Visa, Mastercard, American Express o Discover. Número con la longitud de la marca. Tarjeta no vencida. Titular con nombre y apellido. CVV de 3 dígitos (4 para American Express). Autorización de 4 a 20 caracteres |
| **Bitcoin** | Red (On-chain o Lightning), TXID o factura Lightning, monto recibido en BTC, casilla de confirmación | TXID de 64 caracteres hexadecimales. En Lightning, hash o factura que empiece con *lnbc*. Máximo 8 decimales. Debe marcar *Confirmo que el pago ya apareció en la billetera del restaurante* |
| **Chivo Wallet** | Teléfono, titular, ID o número de confirmación, casilla de confirmación | Celular de 8 dígitos que empiece con 6 o 7. ID de 6 a 36 caracteres. Debe marcar la confirmación de pago recibido |

5. Presione el botón de la ventana para agregar el pago. Aparecerá en la lista; haga clic sobre él para **editarlo**, o use la **papelera** para quitarlo.

![Ventana para agregar un método de pago](img/manual/09-checkout-metodo-pago.png)

> **Importante:** ningún método puede superar lo pendiente. **Solo en efectivo se puede recibir de más**, y el exceso se entrega como vuelto.

> **Nota:** el número completo de la tarjeta y el CVV **no se guardan**. El sistema solo conserva la marca, los últimos 4 dígitos y el código de autorización como referencia.

#### 4.5.4 Aplicar descuento (solo Administrador y Gerente)

1. En el campo **Descuento (%)**, escriba un porcentaje entre 0 y 100.
2. El sistema lo convierte a dólares y lo muestra en el resumen de la orden.
3. Si ya había registrado pagos, ajústelos para que la **Diferencia** vuelva a $0.00.

#### 4.5.5 Procesar el pago

1. Verifique al pie de la columna: **Total de la orden**, **Total registrado** y **Diferencia**. La diferencia debe ser **$0.0**.
2. Presione **Procesar pago**. El botón solo se activa cuando:
   - hay productos en el carrito y ninguno es de demostración,
   - usted tiene un turno de caja abierto,
   - el total es mayor que $0, y
   - la suma de los pagos es igual al total (diferencia $0.00).
3. Si todo es correcto, se muestra **Pago completado exitosamente**, con el **Vuelto a entregar** (si lo hay) y una miniatura del documento.
4. Presione **Ver/Descargar PDF** para abrir la factura, o **Nueva venta** para confirmar, vaciar el carrito y volver al catálogo.

![Confirmación de pago completado con vuelto y miniatura de factura](img/manual/10-checkout-exito.png)

**Qué hace el sistema al procesar el pago:**

1. Valida que el turno esté abierto y pertenezca a la sucursal.
2. Revisa que cada producto esté activo y tenga receta.
3. Calcula los insumos necesarios según las recetas y verifica que haya existencias suficientes en la sucursal.
4. Descuenta los insumos del inventario.
5. Asigna el número correlativo del documento (serie y número).
6. Registra la venta y sus pagos. Si algo falla, **no se guarda nada** y el inventario queda igual.

**Mensajes frecuentes:**

| Mensaje | Causa | Solución |
|---|---|---|
| *No tienes un turno de caja abierto…* | No hay turno abierto a su nombre | Abra su turno en **Caja** |
| *Stock insuficiente para el insumo "X" (disponible: …, requerido: …)* | No hay suficiente insumo en la sucursal para la receta | Reduzca la cantidad, registre una compra o solicite un traslado |
| *El producto "X" no tiene receta configurada* | El producto no tiene insumos asociados | Un Gerente o Administrador debe completar la receta en **Inventario** |
| *El producto "X" está inactivo* | El producto fue desactivado | Quítelo del carrito o pida que se reactive |
| *Revisa los datos del cliente marcados en rojo.* | Datos del cliente incompletos o con formato incorrecto | Corrija los campos señalados |
| *El carrito contiene productos de demostración…* | Se usaron productos de demostración | Registre los productos reales en Inventario |
| *El descuento no puede ser mayor al monto de los productos* | El descuento supera el total | Reduzca el porcentaje |

> **Nota:** la ventana de éxito puede mostrar el texto *Se enviará por correo a …* cuando el cliente tiene email. **La versión actual no envía correos electrónicos**: entregue o descargue el PDF manualmente.

> **Nota:** si el carrito se vacía mientras está en el checkout, verá *El carrito está vacío* y un botón **Volver al catálogo**.

---

### 4.6 Documento emitido (factura / CCF en PDF)

**Roles:** Administrador, Gerente, Cajero.

**Objetivo:** ver, imprimir o descargar el documento de una venta ya emitida.

![Visor del documento PDF de una venta](img/manual/11-documento-pdf.png)

1. Entre desde **Ventas → ícono del ojo (Ver documento)**, o desde **Ver/Descargar PDF** al terminar un cobro.
2. El documento se muestra en un visor integrado, con el logotipo, los datos de la venta, el cliente, el detalle de productos, el subtotal, el IVA y el total.
3. Presione **Descargar PDF** para guardarlo, o **Volver** para regresar.

> **Nota:** el Cajero solo puede abrir documentos de sus propias ventas, y el Gerente solo los de su sucursal. Si intenta abrir otro, verá *Venta no encontrada*.

---

### 4.7 Ventas (historial y anulaciones)

**Roles:** Administrador, Gerente, Cajero.

**Objetivo:** consultar las ventas registradas, ver sus indicadores y, si corresponde, anular una venta.

![Historial de ventas con indicadores, gráficos, filtros y tabla](img/manual/12-ventas.png)

**Alcance según el rol:**

| Rol | Qué ventas ve |
|---|---|
| Cajero | Solo las que registró él mismo |
| Gerente | Las de su sucursal |
| Administrador | Las de todas las sucursales (puede filtrar por una) |

**Flujo de consulta:**

1. Abra **Ventas** en el menú lateral.
2. Revise los indicadores: **Ventas emitidas**, **Ingresos emitidos**, **Ticket promedio** y **Ventas anuladas**.
3. Revise los gráficos: **Ventas emitidas · últimos 7 días** y **Distribución por documento** (Factura vs. Crédito fiscal).
4. Use los **Filtros**: *Sucursal* (solo Administrador), *Tipo de documento*, *Estado* (Emitida o Anulada), *Turno de caja* (número), *Desde* y *Hasta*.
5. En **Transacciones** verá: Documento, Cliente, Registrada por, Sucursal, Fecha, Estado, Total y Acciones.
6. Presione el **ojo** para ver el documento en PDF.

**Anular una venta (Administrador y Gerente):**

1. En la fila de una venta **EMITIDA**, presione el ícono rojo **Anular venta**.
2. Confirme el mensaje *¿Anular la venta …? El inventario de la receta será devuelto.*
3. La venta cambia a **ANULADA** y los insumos de la receta regresan al inventario de la sucursal.

> **Importante:** la anulación **no se puede revertir**. Una venta anulada deja de contar en los indicadores. Si intenta anularla de nuevo, verá *La venta ya se encuentra anulada*.

---

### 4.8 Inventario

**Roles:** Administrador y Gerente (gestión completa). Barista-Cocinero (solo consulta).

**Objetivo:** administrar los productos y sus recetas, las categorías, las existencias por sucursal y los traslados de insumos entre sucursales.

Pestañas: **Productos**, **Categorías**, **Existencias**, **Movimientos** y **Traslados entre sucursales**. Esta última solo la ven el Administrador y el Gerente.

#### 4.8.1 Productos

![Gestión de productos con tarjetas de conteo, filtros y tabla](img/manual/13-inventario-productos.png)

**Consultar:**

1. Abra **Inventario → Productos**.
2. Revise las tarjetas **Total de productos**, **Productos activos** y **Productos inactivos**.
3. Use **Buscar producto** (por nombre o categoría) y el filtro **Estado** (*Todos, Activos, Inactivos*).
4. La tabla muestra 10 productos por página: Imagen, ID, Producto, Categoría, Tipo, Precio, Estado y Acciones.

**Crear o editar un producto (Administrador y Gerente):**

1. Presione **Nuevo producto**, o el **lápiz** de un producto existente.
2. Complete el formulario:
   - **Nombre del producto** *.
   - **Categoría** *.
   - **Tipo de producto**: *Elaborado* (se prepara con varios insumos) o *Reventa* (artículo empacado que se vende tal cual).
   - **Precio de venta ($, IVA incluido)** *.
   - **Estado**: *Activo* o *Inactivo*.
   - **Imagen del producto** (opcional): JPG, PNG o WEBP de hasta 2 MB. Puede conservar o quitar la imagen actual.
3. En **Receta del producto**, presione **Agregar insumo** y, para cada línea, elija el **insumo** y escriba la **Cantidad** que se usa para **una unidad** del producto.
4. Presione **Guardar producto**. Verá *Producto guardado correctamente.*

![Formulario de producto con receta e imagen](img/manual/14-inventario-formulario-producto.png)

**Validaciones del formulario:**

| Mensaje | Causa |
|---|---|
| *Ingresá el nombre del producto.* | Nombre vacío |
| *Seleccioná una categoría.* | No eligió categoría |
| *Ingresá un precio válido.* | Precio vacío o negativo |
| *Agregá al menos un insumo a la receta.* | La receta está vacía |
| *Revisá los insumos y sus cantidades.* | Una línea sin insumo o con cantidad 0 o menor |
| *No se pueden repetir insumos.* | El mismo insumo aparece en dos líneas |
| *La reventa debe consumir una sola unidad.* | Un producto de *Reventa* debe tener exactamente **un** insumo con cantidad **1** |

> **Importante:** **todo producto necesita receta** para poder venderse, porque la venta descuenta el inventario a partir de ella.

**Eliminar un producto:**

1. Presione la **papelera** del producto.
2. Confirme en la ventana *¿Eliminar el producto?*

> **Importante:** según el mensaje de confirmación, *el producto y su receta serán eliminados permanentemente* y la acción no se puede deshacer. Si solo quiere dejar de venderlo por un tiempo, edítelo y cambie su **Estado** a *Inactivo*.

#### 4.8.2 Categorías

![Gestión de categorías de productos](img/manual/15-inventario-categorias.png)

1. Abra **Inventario → Categorías**. La tabla muestra cada categoría y sus **Productos asociados**.
2. Para agregar una (Administrador y Gerente), escriba la **Nueva categoría** y presione **Agregar categoría**.
3. Para eliminar una, presione **Eliminar categoría vacía** y confirme.

| Mensaje | Causa |
|---|---|
| *Escribe el nombre de la categoría.* | Campo vacío |
| *El nombre de la categoría no puede contener números.* | El nombre incluye dígitos |
| *No se puede eliminar mientras tenga productos asociados.* | Solo se pueden eliminar categorías **sin productos** |

#### 4.8.3 Existencias

![Existencias por sucursal con estados Disponible, Stock bajo y Agotado](img/manual/16-inventario-existencias.png)

1. Abra **Inventario → Existencias**.
2. Revise las tarjetas: **Total de registros**, **Stock disponible**, **Stock bajo** y **Stock agotado**.
3. Filtre por **sucursal** y busque con **Buscar insumo**.
4. Marque **Mostrar solo alertas de stock mínimo** para ver únicamente los insumos críticos.
5. Cada fila indica su estado: **Disponible** (verde), **Stock bajo** (ámbar: en el mínimo o por debajo) o **Agotado** (rojo).

#### 4.8.4 Movimientos

![Historial de movimientos de inventario](img/manual/17-inventario-movimientos.png)

1. Abra **Inventario → Movimientos**.
2. Revise **Total de movimientos**, **Entradas de inventario** y **Salidas de inventario**.
3. Filtre por **sucursal**, **Tipo de movimiento** (*Compra, Venta, Ajuste, Anulación, Traslado*) o busque por **insumo o referencia**.
4. La tabla muestra la fecha y hora, el tipo, el insumo, la sucursal, la cantidad (entrada o salida), la referencia y el usuario.

> **Nota:** los movimientos se generan **automáticamente** con las compras, las ventas, las anulaciones y los traslados. La versión actual **no tiene una pantalla para registrar ajustes manuales** de inventario.

#### 4.8.5 Traslados entre sucursales (Administrador y Gerente)

**Objetivo:** pedir insumos a otra sucursal. **El stock solo cambia cuando la sucursal de origen aprueba el pedido.**

![Panel de traslados: nueva solicitud y lista de solicitudes](img/manual/18-inventario-traslados.png)

**Crear una solicitud:**

1. Abra **Inventario → Traslados entre sucursales**.
2. En **Nueva solicitud**:
   - **Sucursal que envía el stock** (origen).
   - **Sucursal que recibe el stock** (destino). Para el Gerente es siempre su propia sucursal.
3. En **Insumos solicitados**, agregue las líneas necesarias con su **insumo** y **cantidad**.
4. (Opcional) Escriba una **Nota**.
5. Presione **Enviar solicitud**. Verá *Solicitud de traslado enviada. Quedó pendiente de respuesta.*

**Atender o cancelar solicitudes:**

1. En **Solicitudes de traslado**, filtre por estado (*Pendientes, Aprobados, Rechazados, Cancelados*), por sucursal y por dirección (*Solicitadas por esta sucursal* o *Por atender en esta sucursal*).
2. Cada solicitud muestra sus insumos, la cantidad pedida y lo **Disponible en origen**.
3. Según su sucursal, podrá:
   - **Aprobar y mover stock** (sucursal de origen): descuenta el stock en el origen y lo suma en el destino.
   - **Rechazar** (sucursal de origen): opcionalmente con un **Motivo de rechazo**.
   - **Cancelar solicitud** (sucursal de destino): solo mientras está pendiente.

| Mensaje | Causa |
|---|---|
| *La sucursal de origen y destino deben ser diferentes.* / *No puedes pedir stock a tu misma sucursal* | Origen y destino iguales |
| *Selecciona un insumo y una cantidad mayor a cero en cada línea.* | Línea incompleta |
| *No repitas insumos en el mismo pedido.* | Insumo duplicado |
| *No se puede aprobar este traslado porque el stock es insuficiente…* | El origen no tiene suficiente insumo |
| *El pedido ya está APROBADO* (u otro estado) | Solo se pueden responder pedidos **PENDIENTES** |

---

### 4.9 Compras y proveedores

**Roles:** Administrador, Gerente.

**Objetivo:** registrar las facturas de compra de insumos, mantener el catálogo de proveedores y controlar las deudas con ellos.

Pestañas: **Registrar Compra**, **Cuentas por Pagar** y **Proveedores**.

> **Nota:** antes de registrar la primera compra, cree al menos un proveedor en la pestaña **Proveedores**.

#### 4.9.1 Proveedores

![Catálogo de proveedores y formulario de registro](img/manual/19-compras-proveedores.png)

1. Abra **Compras → Proveedores**.
2. Use el buscador y la casilla **Mostrar inactivos** para filtrar.
3. Presione **Nuevo Proveedor** y complete:
   - **Nombre o Razón Social** *.
   - **NIT (El Salvador)**: 14 dígitos, formato `0000-000000-000-0`.
   - **NRC**: 6 a 8 dígitos.
   - **Teléfono** y **Correo Electrónico**.
   - **Proveedor activo en el sistema** (solo al editar).
4. Presione **Registrar Proveedor** (o guarde los cambios si está editando).
5. Para desactivar un proveedor, use la acción correspondiente en su fila y confirme *¿Deseas desactivar al proveedor…?*

| Mensaje | Causa |
|---|---|
| *El nombre o razón social del proveedor es obligatorio.* | Nombre vacío |
| *El NIT debe tener 14 dígitos (formato 0000-000000-000-0).* | NIT incompleto |
| *El NRC debe tener entre 6 y 8 dígitos.* | NRC con longitud incorrecta |
| *El formato del correo electrónico no es válido.* | Correo mal escrito |

> **Nota:** un proveedor desactivado no aparece al registrar compras nuevas, pero sus compras anteriores se conservan.

#### 4.9.2 Registrar una compra

![Ingreso de factura o CCF de compra con detalle de insumos](img/manual/20-compras-registrar.png)

1. Abra **Compras → Registrar Compra**. Verá **Ingreso de Factura / CCF de Compra**.
2. Complete los datos generales:
   - **Proveedor** * (solo proveedores activos).
   - **Sucursal Destino** *: el Administrador puede elegirla; para el Gerente queda fija su sucursal.
   - **N° Documento (CCF / Factura)** *: el número impreso en la factura del proveedor.
   - **Fecha de Compra** *.
   - **Condición de Pago** *: *CONTADO (Pagada al momento)* o *CRÉDITO (Genera Cuenta por Pagar)*.
   - **Fecha de Vencimiento** *: solo para compras al crédito.
3. Marque o desmarque **Aplica Crédito Fiscal (IVA 13%)** según el documento del proveedor.
4. En **Detalle de Insumos Comprados**:
   1. Presione **Agregar línea**, o **Buscar insumo** en una línea para abrir el selector.
   2. En el selector puede buscar por nombre o unidad, marcar uno o varios insumos y presionar **Agregar N al detalle**.
   3. Si el insumo no existe, presione **Registrar nuevo insumo**, escriba el **Nombre del insumo** y la **Unidad de medida**, y presione **Guardar y seleccionar**.
   4. Escriba la **Cantidad** y el **Costo Unit. ($)** de cada línea.
5. Revise los totales: **Subtotal Neto**, **IVA (13%)** y **Total Compra**.
6. Presione **Guardar Compra e Ingresar Stock**. Verá *Compra registrada exitosamente. El inventario y los costos promedio fueron actualizados.*

**Qué hace el sistema al guardar:**

- Suma las cantidades compradas a las existencias de la sucursal destino.
- Recalcula el **costo promedio** de cada insumo.
- Si la compra es al **crédito**, crea automáticamente una **cuenta por pagar** con el total.

| Mensaje | Causa |
|---|---|
| *Selecciona un proveedor activo.* | Falta el proveedor |
| *Selecciona la sucursal que recibe la compra.* | Falta la sucursal |
| *Ingresa el número de factura o CCF del proveedor.* | Falta el número de documento |
| *Para compras al CRÉDITO debes indicar la fecha de vencimiento.* | Compra al crédito sin vencimiento |
| *La fecha de vencimiento no puede ser anterior a la fecha de compra.* | Fechas incoherentes |
| *Revisa la línea N: selecciona un insumo, cantidad mayor a 0 y costo válido.* | Línea incompleta |
| *El insumo de la línea N está duplicado. Agrúpalo en una sola fila.* | Insumo repetido |
| *Ya existe una compra registrada con ese número de documento para este proveedor* | La factura ya se había ingresado |

**Historial de compras** (en la misma pestaña, debajo del formulario):

1. Filtre por **Desde (Fecha)**, **Hasta (Fecha)**, **Buscar Documento o Proveedor** y, el Administrador, por **Sucursal**.
2. Revise el **Total Compras Listadas**.
3. Presione **Detalle** en una fila para ver la factura completa: proveedor, sucursal, fecha, condición, insumos, subtotal, IVA y total.
4. **Limpiar** restablece los filtros.

#### 4.9.3 Cuentas por pagar

![Cuentas por pagar con filtros de estado y ventana de abono](img/manual/21-compras-cuentas-por-pagar.png)

1. Abra **Compras → Cuentas por Pagar**.
2. Filtre por estado: **Activas (Pendientes y Parciales)**, **Solo Pendientes**, **Con Abono Parcial** o **Pagadas**.
3. Revise el **Saldo Pendiente Listado** y la tabla: Proveedor, Factura / CCF, Sucursal, Vencimiento, Monto Original, Saldo Pendiente y Estado.
4. Para pagar, presione **Abonar** en la cuenta:
   1. El **Monto a Abonar ($)** viene lleno con el saldo completo. Puede reducirlo para hacer un abono parcial.
   2. Elija el **Método de Pago**: *EFECTIVO, TRANSFERENCIA, CHEQUE* o *TARJETA*.
   3. Presione **Confirmar Pago**.
5. La cuenta pasa a **PARCIAL** si queda saldo, o a **PAGADA** si se liquida. Las cuentas pagadas muestran *Saldada*.

| Mensaje | Causa |
|---|---|
| *Ingresa un monto válido mayor a $0.00.* | Monto vacío o cero |
| *El abono (…) no puede superar el saldo pendiente (…).* | Abono mayor que la deuda |
| *Esta cuenta ya se encuentra pagada* | La cuenta ya está liquidada |
| *No tienes permiso sobre esta sucursal* | Gerente intentando pagar una cuenta de otra sucursal |

---

### 4.10 Personal y planilla

**Roles:** Administrador, Gerente.

**Objetivo:** administrar empleados, generar la planilla quincenal y, el Administrador, gestionar los parámetros legales y los usuarios del sistema.

Pestañas: **Empleados**, **Planillas**, **Parámetros legales** y **Usuarios y roles**. Esta última solo la ve el Administrador.

#### 4.10.1 Empleados

![Listado de empleados y formulario de registro](img/manual/22-personal-empleados.png)

1. Abra **Personal → Empleados**.
2. Use **Buscar empleados** (nombre, DUI, cargo o sucursal) y la casilla **Incluir empleados inactivos**.
3. La tabla muestra: Código (`EMP-0001`), Empleado, Cargo, Sucursal, Salario mensual, Estado y Acciones.
4. Para registrar un empleado, presione **Nuevo empleado** y complete **todos** los campos:
   - **Nombres** y **Apellidos**.
   - **DUI**: formato `00000000-0`. El guion se coloca solo.
   - **NIT**: formato `0000-000000-000-0`. Los guiones se colocan solos.
   - **Número ISSS** y **Número AFP**.
   - **Cargo**: *Administrador, Gerente, Barista* o *Cocinero*.
   - **Salario mensual**.
   - **Fecha de ingreso**.
   - **Sucursal**.
5. Presione **Guardar empleado**. Verá *Empleado creado.*
6. Para modificar un empleado, presione **Editar**. Al editar aparece la casilla **Empleado activo**, que sirve para darlo de baja o reactivarlo.

| Mensaje | Causa |
|---|---|
| *El DUI debe tener 8 dígitos, guion y 1 dígito.* | DUI incompleto |
| *El NIT debe tener 14 dígitos en formato 0000-000000-000-0.* | NIT incompleto |
| *Ya existe un empleado con ese DUI* | El DUI ya está registrado |

> **Nota (Gerente):** solo ve y administra a los empleados de su sucursal.

#### 4.10.2 Planillas (quincenales)

![Generación de planilla y listado de planillas existentes](img/manual/23-personal-planillas.png)

**Generar una planilla:**

1. Abra **Personal → Planillas**.
2. En **Generación automática**, elija el **Año**, el **Mes** y la **Quincena**:
   - *1 · días 1–15*
   - *2 · día 16 a fin de mes*
3. Presione **Generar planilla**. Se abre el **Detalle de planilla** en estado **BORRADOR**.

**Cómo se calcula:** la planilla incluye a los **empleados activos de la sucursal de su usuario** que ya habían ingresado al cierre de la quincena. Para cada empleado se calcula el salario quincenal (mitad del mensual) y se descuentan:

| Deducción | Regla (valores de la base de prueba) |
|---|---|
| **ISSS** | 3 % del salario, con base máxima de $1,000 mensuales (la mitad por quincena) |
| **AFP** | 7.25 % del salario |
| **Renta** | Según la tabla de **tramos quincenales** de retención |

> **Nota:** los porcentajes y los tramos se toman de **Parámetros legales** al momento de generar. La planilla es **autocalculada**: los importes **no se pueden editar a mano** en la pantalla.

![Detalle de planilla con deducciones por empleado y totales](img/manual/24-personal-detalle-planilla.png)

**Ciclo de vida de una planilla:**

```
BORRADOR ──(Aprobar planilla)──► APROBADA ──(Marcar como pagada)──► PAGADA
    │
    └──(Eliminar borrador)──► se elimina y se puede volver a generar
```

1. En el **Detalle de planilla** revise los totales (*ISSS total, AFP total, Renta total, Neto total*) y la tabla por empleado (salario, otros ingresos, ISSS, AFP, renta, otras deducciones y **Neto a pagar**).
2. Si encuentra un error (por ejemplo, un salario mal registrado), presione **Eliminar borrador**, corrija el dato del empleado y vuelva a generar.
3. Si todo es correcto, presione **Aprobar planilla** y confirme.
4. Cuando se realice el pago, presione **Marcar como pagada** y confirme. Se registran la fecha, la hora y el usuario que pagó.

> **Importante:** una planilla **aprobada ya no se puede eliminar ni regenerar**, y marcarla como **pagada no se puede deshacer**.

**Consultar planillas:** en **Planillas existentes** verá las del mes y año seleccionados (período, sucursal, fechas, número de empleados, total neto, estado y fecha de pago). Presione **Consultar** para abrir su detalle.

| Mensaje | Causa |
|---|---|
| *Ya existe una planilla para esa sucursal y quincena* | Esa quincena ya se generó. Elimine el borrador si necesita regenerarla |
| *No hay empleados activos en esta sucursal para esa quincena* | No hay empleados activos con fecha de ingreso dentro del período |
| *Solo se puede aprobar una planilla en estado BORRADOR…* | Acción no permitida para el estado actual |

#### 4.10.3 Parámetros legales

![Parámetros legales y tramos de retención de renta](img/manual/25-personal-parametros.png)

1. Abra **Personal → Parámetros legales**.
2. Cada parámetro muestra su descripción, su clave, el **Valor** (en % o en $) y la fecha **Vigente desde**. Los parámetros de la base de prueba son *Aporte laboral ISSS*, *Base máxima de cotización ISSS (mensual)*, *Aporte laboral AFP* e *Impuesto al Valor Agregado*.
3. **Administrador:** modifique el valor o la fecha y presione **Guardar** en ese parámetro.
4. **Gerente:** solo puede consultarlos; los campos aparecen desactivados.
5. En **Tramos de retención de renta** se muestra la tabla de consulta: periodicidad, tramo, desde, hasta, sobre exceso, % exceso y cuota fija.

> **Importante:** los cambios en los parámetros **solo afectan a las planillas que se generen después**. Las planillas existentes conservan sus cálculos. Los tramos de renta no se pueden editar desde esta pantalla.

#### 4.10.4 Usuarios y roles (solo Administrador)

![Usuarios y roles con creación de acceso](img/manual/26-personal-usuarios.png)

**Crear un usuario:**

1. Abra **Personal → Usuarios y roles**.
2. Presione **Crear usuario**.
3. Complete:
   - **Empleado activo sin usuario**: cada empleado puede tener un solo usuario. Si la lista está vacía, registre primero al empleado.
   - **Rol**: *Administrador, Gerente, Cajero* o *Barista-Cocinero*.
   - **Nombre de usuario**: mínimo 3 caracteres.
   - **Contraseña inicial**: mínimo 6 caracteres.
4. Presione **Crear usuario**. Verá *Usuario creado correctamente.* Entregue las credenciales al empleado de forma segura.

**Cambiar el rol o desactivar un usuario:**

1. En la tabla, cambie el **Rol** con el selector de la fila. El cambio se guarda al instante.
2. Presione el botón de **Estado** (*Activo · desactivar* / *Inactivo · activar*) para bloquear o permitir el acceso.
3. Verá *Permisos de usuario actualizados.*

> **Importante:** por seguridad, **no puede cambiar su propio rol ni desactivar su propia cuenta**. Los controles de su fila aparecen bloqueados.

> **Nota:** el cambio de rol se aplica al usuario afectado **la próxima vez que inicie sesión**.

---

## 5. Preguntas frecuentes (FAQ) y solución de problemas

### 5.1 Ventas y caja

**¿Por qué no se activa el botón "Procesar pago"?**
Revise que se cumplan todas estas condiciones:
1. Tiene un **turno de caja abierto** a su nombre (aviso rojo: *No tienes un turno de caja abierto…*).
2. La **Diferencia** es exactamente $0.00. Agregue o ajuste los pagos.
3. El carrito no tiene productos de demostración.
4. El total es mayor que $0.

**Intento cobrar y aparece "No tienes un turno de caja abierto".**
Vaya a **Caja → Turno actual** desde el menú lateral (sin recargar la página), elija la caja, escriba el monto inicial y presione **Abrir turno**. Luego vuelva al **Catálogo**: el carrito se conserva.

**Aparece "Ya existe un turno abierto para esta caja".**
Otra persona tiene abierta esa caja. Solo puede haber un turno abierto por caja. Elija otra caja o pida al usuario que la abrió que cierre su turno.

**No puedo cerrar el turno de otra persona.**
Es correcto: solo el usuario que abrió el turno puede cerrarlo (*El turno ya fue cerrado, no existe o pertenece a otro usuario*).

**Aparece "Stock insuficiente para el insumo…".**
La sucursal no tiene suficiente insumo para preparar lo pedido. Puede:
1. Reducir la cantidad del producto en el carrito.
2. Pedir a un Gerente que registre una **compra** del insumo (ver [4.9.2](#492-registrar-una-compra)).
3. Pedir un **traslado** desde otra sucursal (ver [4.8.5](#485-traslados-entre-sucursales-administrador-y-gerente)).

> **Nota:** en una base recién instalada, los insumos **no tienen existencias**. Antes de la primera venta debe registrarse al menos una compra.

**Aparece "El producto X no tiene receta configurada".**
Un Administrador o Gerente debe editar el producto en **Inventario → Productos** y agregar al menos un insumo en la receta.

**El catálogo muestra un aviso amarillo de "productos de demostración".**
El sistema no encontró productos activos en el servidor o no pudo conectarse con él. Los productos de demostración no se pueden cobrar. Registre los productos reales en Inventario o verifique que el servidor esté en ejecución.

**No veo el campo "Descuento (%)".**
Solo los roles **Administrador** y **Gerente** pueden aplicar descuentos.

**Me equivoqué en una venta ya cobrada.**
Un **Gerente** o **Administrador** debe anularla desde **Ventas** (el inventario se devuelve). Después, registre la venta correcta.

**El cliente necesita CCF, pero aparece "debe estar registrado como contribuyente".**
El cliente seleccionado se registró como consumidor final. Para emitir un CCF, deje la búsqueda vacía y llene los datos fiscales completos (Nombre, NIT, NRC, Giro y Dirección) con el tipo **Crédito fiscal** seleccionado. Así se crea un perfil de contribuyente.

**El cliente no recibió la factura por correo.**
La versión actual no envía correos. Presione **Ver/Descargar PDF** y entregue el documento por otro medio.

**Escribí observaciones al cerrar caja y no aparecen en otra computadora.**
Las notas de apertura y las observaciones de cierre se guardan solo en el navegador donde se escribieron.

### 5.2 Acceso y permisos

**No veo un módulo en el menú lateral.**
Su rol no tiene acceso a ese módulo (ver la [tabla de permisos](#31-acceso-a-módulos)). Si lo necesita, solicite al Administrador un cambio de rol.

**Aparece "No tienes permiso para realizar esta accion".**
El servidor rechazó la operación porque su rol no la permite. Por ejemplo, un Cajero no puede anular ventas y un Gerente no puede modificar parámetros legales.

**Las pantallas dejaron de cargar y aparece "Token invalido o vencido".**
Su sesión de 8 horas venció. Presione **Cerrar sesión** y vuelva a entrar.

**Olvidé mi contraseña.**
No existe recuperación automática. Comuníquese con el Administrador.

**Me cambiaron el rol, pero sigo viendo los mismos módulos.**
Cierre sesión y vuelva a entrar para que se aplique el nuevo rol.

### 5.3 Inventario, compras y planilla

**No puedo eliminar una categoría.**
Solo se eliminan categorías **sin productos asociados**. Mueva sus productos a otra categoría o elimínelos primero.

**Las existencias no coinciden con lo esperado después de una venta.**
Presione **Actualizar** en **Existencias**. Si la diferencia persiste, repórtela al equipo técnico.
[VERIFICAR EN CÓDIGO: la consulta de existencias se calcula a partir del historial de movimientos, mientras que la venta valida contra el saldo de la sucursal. Ver la observación O-1 de la documentación técnica.]

**No puedo registrar una compra con el mismo número de factura.**
El sistema impide registrar dos veces la misma factura del mismo proveedor. Verifique en el **Historial de compras** si ya fue ingresada.

**Necesito corregir una planilla aprobada.**
Una planilla aprobada no se puede eliminar ni regenerar desde el sistema. Solo los borradores se pueden eliminar.

**La planilla de una quincena ya existe.**
Abra la planilla existente con **Consultar**. Si está en **BORRADOR**, puede eliminarla y generarla de nuevo.

### 5.4 Problemas técnicos

| Síntoma | Posible causa | Qué hacer |
|---|---|---|
| Ninguna pantalla carga datos y aparecen errores de conexión | El servidor (backend) o la base de datos están detenidos | Avise al responsable técnico para que inicie los servicios |
| Un formulario se queda en *Cargando…* | Conexión lenta o servidor ocupado | Presione **Actualizar** o recargue la página (F5) |
| El PDF no se genera (*No se pudo generar el PDF*) | Error temporal del navegador | Intente de nuevo, o use **Ventas → Ver documento → Descargar PDF** |
| La imagen del producto no se sube | Formato o tamaño no permitido | Use JPG, PNG o WEBP de máximo 2 MB |

---

## 6. Glosario de términos

| Término | Definición |
|---|---|
| **Abono** | Pago parcial o total de una cuenta por pagar a un proveedor |
| **AFP** | Administradora de Fondos de Pensiones. Aporte laboral que se descuenta del salario (7.25 % en la base de prueba) |
| **Anulación** | Acción que invalida una venta emitida y devuelve al inventario los insumos de su receta |
| **Arqueo de caja** | Conteo físico del dinero y los comprobantes al cerrar un turno, comparado contra lo esperado |
| **Borrador (planilla)** | Estado inicial de una planilla generada; se puede revisar y eliminar antes de aprobarla |
| **Caja** | Punto físico de cobro de una sucursal (por ejemplo, *Caja 1*) |
| **Carrito** | Lista de productos del pedido en preparación |
| **Categoría** | Agrupación de productos del catálogo (por ejemplo, *Bebidas calientes*) |
| **CCF (Comprobante de Crédito Fiscal)** | Documento tributario para clientes contribuyentes. Requiere NIT, NRC, giro y dirección |
| **Checkout** | Pantalla donde se registran el cliente y los pagos y se emite el documento |
| **Chivo Wallet** | Billetera digital salvadoreña aceptada como método de pago |
| **Condición de pago** | Forma de pagar una compra: *Contado* (en el momento) o *Crédito* (genera una cuenta por pagar) |
| **Consumidor final (Factura)** | Documento tributario para clientes que no son contribuyentes |
| **Contribuyente** | Cliente inscrito en el registro de IVA que puede recibir un CCF |
| **Correlativo** | Número consecutivo y único de cada documento emitido por sucursal, tipo y serie |
| **Costo promedio** | Costo unitario de un insumo, recalculado con cada compra |
| **Cuenta por pagar** | Deuda con un proveedor originada por una compra al crédito |
| **Diferencia (caja)** | Resultado de *Contado − Esperado* al cerrar un turno. Positiva = sobrante, negativa = faltante |
| **DUI** | Documento Único de Identidad (formato `00000000-0`) |
| **Elaborado** | Tipo de producto que se prepara con varios insumos según su receta |
| **Existencias / Stock** | Cantidad disponible de un insumo en una sucursal |
| **Fondo inicial** | Efectivo con el que se abre un turno de caja |
| **Giro** | Actividad económica del contribuyente, requerida en el CCF |
| **Insumo** | Materia prima o material que se consume al preparar productos (café, leche, vasos, etc.) |
| **ISSS** | Instituto Salvadoreño del Seguro Social. Aporte laboral (3 % con base máxima en la base de prueba) |
| **IVA** | Impuesto al Valor Agregado (13 %). Los precios de venta ya lo incluyen |
| **Lightning** | Red de pagos rápidos de Bitcoin |
| **Movimiento de inventario** | Registro de cada entrada o salida de un insumo: compra, venta, ajuste, anulación o traslado |
| **NIT** | Número de Identificación Tributaria (formato `0000-000000-000-0`) |
| **NRC** | Número de Registro de Contribuyente (6 a 8 dígitos) |
| **On-chain** | Pago de Bitcoin registrado directamente en la cadena de bloques; se identifica con un TXID |
| **Pago mixto** | Cobro de una venta combinando dos o más métodos de pago |
| **Parámetro legal** | Valor configurable usado en los cálculos de planilla e impuestos (ISSS, AFP, IVA) |
| **Planilla quincenal** | Cálculo del pago a empleados por quincena (días 1–15 o del 16 a fin de mes) |
| **Quincena** | Mitad de un mes para efectos de pago de salarios |
| **Receta** | Lista de insumos y cantidades necesarios para preparar una unidad de un producto |
| **Renta (retención)** | Impuesto sobre la renta retenido del salario según los tramos vigentes |
| **Reventa** | Tipo de producto empacado que se vende tal cual; su receta consume una sola unidad de un insumo |
| **Rol** | Perfil de permisos de un usuario: Administrador, Gerente, Cajero o Barista-Cocinero |
| **Stock mínimo** | Cantidad de referencia de un insumo; al llegar a ella o por debajo se genera una alerta |
| **Sucursal** | Local del restaurante (por ejemplo, *Orígenes Centro* y *Orígenes Escalón* en la base de prueba) |
| **Ticket promedio** | Importe promedio por venta en un período |
| **Traslado** | Envío de insumos de una sucursal a otra, previa aprobación de la sucursal de origen |
| **Turno de caja** | Período durante el cual un usuario opera una caja, desde la apertura hasta el cierre |
| **TXID** | Identificador de una transacción de Bitcoin (64 caracteres hexadecimales) |
| **Vuelto** | Cambio que se entrega al cliente cuando paga en efectivo un monto mayor al cobrado |

---

## Anexo: capturas de pantalla pendientes

Guarde las imágenes en `docs/img/manual/` con los nombres usados en este documento:

| Archivo | Pantalla |
|---|---|
| `00-portada-login.png` | Portada / inicio de sesión |
| `01-login.png` | Formulario de inicio de sesión |
| `02-layout-general.png` | Menú lateral, encabezado y campana de alertas |
| `03-resumen.png` | Resumen general |
| `04-caja-apertura.png` | Apertura de turno |
| `05-caja-cierre.png` | Cierre de caja |
| `06-caja-historial.png` | Historial de cierres |
| `07-catalogo.png` | Catálogo con carrito |
| `08-checkout.png` | Checkout completo |
| `09-checkout-metodo-pago.png` | Ventana de método de pago |
| `10-checkout-exito.png` | Pago completado |
| `11-documento-pdf.png` | Visor del documento PDF |
| `12-ventas.png` | Historial de ventas |
| `13-inventario-productos.png` | Gestión de productos |
| `14-inventario-formulario-producto.png` | Formulario de producto con receta |
| `15-inventario-categorias.png` | Categorías |
| `16-inventario-existencias.png` | Existencias |
| `17-inventario-movimientos.png` | Movimientos |
| `18-inventario-traslados.png` | Traslados entre sucursales |
| `19-compras-proveedores.png` | Proveedores |
| `20-compras-registrar.png` | Registrar compra |
| `21-compras-cuentas-por-pagar.png` | Cuentas por pagar |
| `22-personal-empleados.png` | Empleados |
| `23-personal-planillas.png` | Planillas |
| `24-personal-detalle-planilla.png` | Detalle de planilla |
| `25-personal-parametros.png` | Parámetros legales |
| `26-personal-usuarios.png` | Usuarios y roles |
