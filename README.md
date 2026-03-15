# Practico 1 - BancoEstado con PostgreSQL

Proyecto de la leccion 6 resuelto con:

- `client/` para el frontend en HTML, CSS y JavaScript
- `server/` para la API en Node.js + Express
- `sql/` para el esquema relacional en PostgreSQL

## Requerimiento resuelto

Se modela la siguiente regla de negocio:

- un cliente puede tener maximo una cuenta RUT
- un cliente puede tener varias cuentas de ahorro
- no se puede dejar a un cliente sin ninguna cuenta al eliminar una cuenta individual

## Estructura

```txt
practico1/
  client/
    index.html
    app.js
    styles.css
  server/
    app.js
    package.json
    .env.example
    config/
      db.js
    services/
      bancoService.js
  sql/
    schema.sql
  README.md
```

## Base de datos

1. Crear una base PostgreSQL, por ejemplo:

```sql
CREATE DATABASE bancoestado_practico1;
```

2. Copiar el archivo de ejemplo de variables de entorno:

```bash
cd server
copy .env.example .env
```

3. Ajustar los datos de conexion en `server/.env`.

El servidor crea las tablas automaticamente al iniciar. Si prefieres hacerlo manualmente, puedes ejecutar `sql/schema.sql`.

## Instalar y ejecutar

Desde la carpeta del servidor:

```bash
cd server
npm install
npm run dev
```

O en modo normal:

```bash
npm start
```

## Abrir el frontend

Con el servidor iniciado, abre:

```txt
http://localhost:3000
```

## Endpoints principales

- `GET /clientes`
- `GET /clientes/con-rut`
- `POST /clientes`
- `POST /clientes/:clienteId/cuenta-rut`
- `POST /clientes/:clienteId/cuentas-ahorro`
- `DELETE /clientes/:clienteId`
- `DELETE /clientes/:clienteId/cuenta-rut`
- `DELETE /clientes/:clienteId/cuentas-ahorro/:cuentaId`

## Datos que maneja la interfaz

- crear cliente nuevo con cuenta RUT
- crear cliente nuevo con cuenta de ahorro
- agregar cuenta RUT a cliente existente
- agregar cuenta de ahorro a cliente existente
- listar todos los clientes y sus cuentas
- listar clientes con cuenta RUT
- eliminar cliente completo
- eliminar cuenta RUT
- eliminar cuenta de ahorro
