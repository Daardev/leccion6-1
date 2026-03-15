require("dotenv").config();

const path = require("path");
const express = require("express");

const { initializeDatabase } = require("./config/db");
const bancoService = require("./services/bancoService");

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

app.use("/", express.static(path.join(__dirname, "..", "client")));

function enviarError(res, error) {
  const status = error.statusCode || 500;
  return res.status(status).json({
    error: error.message || "Ocurrio un error inesperado"
  });
}

app.get("/health", async (req, res) => {
  try {
    await bancoService.probarConexion();
    return res.json({ mensaje: "Servidor y base de datos operativos" });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.get("/clientes", async (req, res) => {
  try {
    const clientes = await bancoService.obtenerClientes();
    return res.json(clientes);
  } catch (error) {
    return enviarError(res, error);
  }
});

app.get("/clientes/con-rut", async (req, res) => {
  try {
    const clientes = await bancoService.obtenerClientesConRut();
    return res.json(clientes);
  } catch (error) {
    return enviarError(res, error);
  }
});

app.post("/clientes", async (req, res) => {
  try {
    const cliente = await bancoService.crearClienteConCuenta(req.body);
    return res.status(201).json({
      mensaje: "Cliente creado correctamente",
      cliente
    });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.post("/clientes/:clienteId/cuenta-rut", async (req, res) => {
  try {
    const cuentaRut = await bancoService.agregarCuentaRut(
      Number(req.params.clienteId),
      req.body
    );

    return res.status(201).json({
      mensaje: "Cuenta RUT agregada correctamente",
      cuentaRut
    });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.post("/clientes/:clienteId/cuentas-ahorro", async (req, res) => {
  try {
    const cuentaAhorro = await bancoService.agregarCuentaAhorro(
      Number(req.params.clienteId),
      req.body
    );

    return res.status(201).json({
      mensaje: "Cuenta de ahorro agregada correctamente",
      cuentaAhorro
    });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.delete("/clientes/:clienteId", async (req, res) => {
  try {
    await bancoService.eliminarCliente(Number(req.params.clienteId));
    return res.json({ mensaje: "Cliente y cuentas eliminados correctamente" });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.delete("/clientes/:clienteId/cuenta-rut", async (req, res) => {
  try {
    await bancoService.eliminarCuentaRut(Number(req.params.clienteId));
    return res.json({ mensaje: "Cuenta RUT eliminada correctamente" });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.delete("/clientes/:clienteId/cuentas-ahorro/:cuentaId", async (req, res) => {
  try {
    await bancoService.eliminarCuentaAhorro(
      Number(req.params.clienteId),
      Number(req.params.cuentaId)
    );

    return res.json({ mensaje: "Cuenta de ahorro eliminada correctamente" });
  } catch (error) {
    return enviarError(res, error);
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: "Ruta no encontrada"
  });
});

async function iniciarServidor() {
  try {
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No fue posible iniciar el servidor:", error.message);
    process.exit(1);
  }
}

iniciarServidor();
