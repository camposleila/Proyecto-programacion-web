# Tarantines SV: ERP Y POS

## Proyecto desarrollado por Mirror Tech

Sistema web integral diseñado para administrar la operación comercial, inventario basado en recetas, turnos de caja, compras a proveedores y planilla quincenal de **Tarantines**. Desarrollado como proyecto de **Programación Web (Caso 1)** por un equipo de 8 integrantes.

## Stack Tecnológico

* **Frontend:** React.js + Vite
* **Backend:** Node.js + Express
* **Base de Datos:** PostgreSQL (driver `pg` con conversión automática de `NUMERIC` a número)
* **Autenticación y Seguridad:** JSON Web Tokens (`JWT`) + `bcryptjs`
* **Pruebas de API:** Postman (colecciones versionadas en `/postman`)

---

## Arquitectura y Estructura del Proyecto

```text
Proyecto-programacion-web/
├── backend/
│   ├── config/           conexión a PostgreSQL (Pool de pg) y lectura del .env
│   ├── controllers/      lógica de cada endpoint
│   ├── datos_quemados/   datos de ejemplo (JSON) para avanzar sin base de datos
│   ├── middleware/       manejo de errores, autenticación, roles
│   ├── routes/           rutas de la API (una por módulo)
│   ├── scripts/          setup-db.js (crea la base, tablas y semilla)
│   ├── app.js            configuración de Express
│   └── server.js         arranque del servidor
├── database/             scripts SQL (esquema y datos semilla)
├── docs/                 documentación (guía de arranque, etc.)
├── frontend/src/         assets, components, services (api.js)
├── postman/              colección de pruebas de la API
├── docker-compose.yml    PostgreSQL del proyecto
└── .env.example          variables de entorno (copiar como .env)
```

## Arranque rápido

```bash
copy .env.example .env      # Mac/Linux: cp .env.example .env
docker compose up -d        # levanta PostgreSQL (puerto 5433)
cd backend
npm install
npm run db:setup            # crea usuario, base, tablas y semilla
npm run dev
```

Prueba: `http://localhost:3000/api/health`

## Enlace a flujo de trabajo de trabajo 
[Enlace](https://mirror-tech-uca.atlassian.net/?continue=https%3A%2F%2Fmirror-tech-uca.atlassian.net%2Fwelcome%2Fsoftware%3FprojectId%3D10000&atlOrigin=eyJpIjoiMzA4MGZmYmNlNDJlNDBlYmI1MzNjYWQ2OTc0YjUwMmUiLCJwIjoiamlyYS1zb2Z0d2FyZSJ9)
