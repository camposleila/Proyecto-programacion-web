# Tarantines SV: ERP Y POS

## Proyecto desarrollado por Mirror Tech

Sistema web integral diseñado para administrar la operación comercial, inventario basado en recetas, turnos de caja, compras a proveedores y planilla quincenal de **Tarantines**. Desarrollado como proyecto de **Programación Web (Caso 1)** por un equipo de 8 integrantes.

## Stack Tecnológico

* **Frontend:** React.js + Vite
* **Backend:** Node.js + Express
* **Base de Datos:** PostgreSQL
* **Autenticación y Seguridad:** JSON Web Tokens (`JWT`) + `bcryptjs`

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
├── docker-compose.yml    PostgreSQL (db) y backend (API) del proyecto
└── .env.example          variables de entorno (copiar como .env)
```

## Arranque rápido

```bash
copy .env.example .env      # Mac/Linux: cp .env.example .env
docker compose up -d db     # levanta solo PostgreSQL (puerto 5433)
cd backend
npm install
npm run db:setup            # crea usuario, base, tablas y semilla
npm run dev
```

Prueba: `http://localhost:3000/api/health`

`docker compose up -d` (sin `db`) también levanta el backend en Docker en el puerto 3000; en ese caso no ejecutes `npm run dev` en `backend`. Para el frontend en local, usa `VITE_API_URL=http://localhost:3000/api` en `frontend/.env`. Los pasos completos están en la sección 5.3 de `docs/documentacion_tecnica.md`.

## Enlace a flujo de trabajo
[Flujo de trabajo - Jira](https://mirror-tech-uca.atlassian.net/?continue=https%3A%2F%2Fmirror-tech-uca.atlassian.net%2Fwelcome%2Fsoftware%3FprojectId%3D10000&atlOrigin=eyJpIjoiMzA4MGZmYmNlNDJlNDBlYmI1MzNjYWQ2OTc0YjUwMmUiLCJwIjoiamlyYS1zb2Z0d2FyZSJ9)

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
