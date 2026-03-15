const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;

const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false
    })
  : new Pool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || "bancoestado_practico1",
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "postgres",
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false
    });

const schemaSql = `
CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  identificacion VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cuentas_rut (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL UNIQUE REFERENCES clientes(id) ON DELETE CASCADE,
  numero_cuenta VARCHAR(30) NOT NULL UNIQUE,
  saldo NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cuentas_ahorro (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  numero_cuenta VARCHAR(30) NOT NULL UNIQUE,
  alias VARCHAR(80) NOT NULL,
  saldo NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;

async function query(text, params) {
  return pool.query(text, params);
}

async function getClient() {
  return pool.connect();
}

async function initializeDatabase() {
  await pool.query(schemaSql);
}

module.exports = {
  getClient,
  initializeDatabase,
  pool,
  query
};
