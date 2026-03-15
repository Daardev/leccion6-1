const db = require("../config/db");

function crearError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function esSoloNumeros(valor) {
  return /^\d+$/.test(String(valor || "").trim());
}

function obtenerMensajeConstraint(error) {
  const constraintMessages = {
    clientes_identificacion_key: "Ya existe un cliente con ese RUT",
    clientes_email_key: "Ya existe un cliente con ese correo",
    cuentas_rut_cliente_id_key: "El cliente ya tiene una cuenta RUT",
    cuentas_rut_numero_cuenta_key: "El numero de cuenta RUT ya existe",
    cuentas_ahorro_numero_cuenta_key: "El numero de cuenta de ahorro ya existe"
  };

  return constraintMessages[error.constraint] || null;
}

function validarCliente(payload) {
  const { nombre, identificacion, email, tipoCuenta } = payload;

  if (!nombre || !identificacion || !email || !tipoCuenta) {
    throw crearError(
      "Debe enviar nombre, identificacion, email y tipoCuenta",
      400
    );
  }

  if (!["rut", "ahorro"].includes(tipoCuenta)) {
    throw crearError("tipoCuenta debe ser rut o ahorro", 400);
  }

  if (!esSoloNumeros(identificacion)) {
    throw crearError("El RUT del cliente debe contener solo numeros", 400);
  }
}

function validarCuentaRut(payload) {
  const { numeroCuenta, saldo } = payload;

  if (!numeroCuenta) {
    throw crearError("Debe enviar el numero de la cuenta RUT", 400);
  }

  if (saldo === undefined || Number.isNaN(Number(saldo)) || Number(saldo) < 0) {
    throw crearError("El saldo de la cuenta RUT debe ser un numero valido", 400);
  }
}

function validarCuentaAhorro(payload) {
  const { numeroCuenta, alias, saldo } = payload;

  if (!numeroCuenta || !alias) {
    throw crearError(
      "Debe enviar numeroCuenta y alias para la cuenta de ahorro",
      400
    );
  }

  if (saldo === undefined || Number.isNaN(Number(saldo)) || Number(saldo) < 0) {
    throw crearError(
      "El saldo de la cuenta de ahorro debe ser un numero valido",
      400
    );
  }
}

async function obtenerClienteBase(client, clienteId) {
  const result = await client.query(
    "SELECT id, nombre, identificacion, email, created_at FROM clientes WHERE id = $1",
    [clienteId]
  );

  return result.rows[0] || null;
}

async function obtenerClienteConCuentasDesdeClient(client, clienteId) {
  const cliente = await obtenerClienteBase(client, clienteId);

  if (!cliente) {
    return null;
  }

  const cuentaRutResult = await client.query(
    `SELECT id, numero_cuenta AS "numeroCuenta", saldo, created_at AS "createdAt"
     FROM cuentas_rut
     WHERE cliente_id = $1`,
    [clienteId]
  );

  const ahorroResult = await client.query(
    `SELECT id, numero_cuenta AS "numeroCuenta", alias, saldo, created_at AS "createdAt"
     FROM cuentas_ahorro
     WHERE cliente_id = $1
     ORDER BY id ASC`,
    [clienteId]
  );

  return {
    id: cliente.id,
    nombre: cliente.nombre,
    identificacion: cliente.identificacion,
    email: cliente.email,
    createdAt: cliente.created_at,
    cuentaRut: cuentaRutResult.rows[0] || null,
    cuentasAhorro: ahorroResult.rows
  };
}

async function obtenerClientes() {
  const clientesResult = await db.query(
    "SELECT id FROM clientes ORDER BY id ASC"
  );

  const clientes = [];

  for (const row of clientesResult.rows) {
    const cliente = await obtenerClienteConCuentas(row.id);
    clientes.push(cliente);
  }

  return clientes;
}

async function obtenerClientesConRut() {
  const clientesResult = await db.query(
    `SELECT c.id
     FROM clientes c
     INNER JOIN cuentas_rut cr ON cr.cliente_id = c.id
     ORDER BY c.id ASC`
  );

  const clientes = [];

  for (const row of clientesResult.rows) {
    const cliente = await obtenerClienteConCuentas(row.id);
    clientes.push(cliente);
  }

  return clientes;
}

async function obtenerClienteConCuentas(clienteId) {
  const client = await db.getClient();

  try {
    const cliente = await obtenerClienteConCuentasDesdeClient(client, clienteId);

    if (!cliente) {
      throw crearError("Cliente no encontrado", 404);
    }

    return cliente;
  } finally {
    client.release();
  }
}

async function crearClienteConCuenta(payload) {
  validarCliente(payload);

  const client = await db.getClient();

  try {
    await client.query("BEGIN");

    const clienteResult = await client.query(
      `INSERT INTO clientes (nombre, identificacion, email)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [payload.nombre.trim(), payload.identificacion.trim(), payload.email.trim()]
    );

    const clienteId = clienteResult.rows[0].id;

    if (payload.tipoCuenta === "rut") {
      validarCuentaRut(payload);

      await client.query(
        `INSERT INTO cuentas_rut (cliente_id, numero_cuenta, saldo)
         VALUES ($1, $2, $3)`,
        [clienteId, payload.numeroCuenta.trim(), Number(payload.saldo)]
      );
    }

    if (payload.tipoCuenta === "ahorro") {
      validarCuentaAhorro(payload);

      await client.query(
        `INSERT INTO cuentas_ahorro (cliente_id, numero_cuenta, alias, saldo)
         VALUES ($1, $2, $3, $4)`,
        [
          clienteId,
          payload.numeroCuenta.trim(),
          payload.alias.trim(),
          Number(payload.saldo)
        ]
      );
    }

    await client.query("COMMIT");

    return obtenerClienteConCuentas(clienteId);
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw crearError(
        obtenerMensajeConstraint(error) ||
          "Ya existe un cliente o cuenta con uno de los datos unicos enviados",
        409
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

async function agregarCuentaRut(clienteId, payload) {
  if (!clienteId) {
    throw crearError("Debe enviar un cliente valido", 400);
  }

  validarCuentaRut(payload);

  const client = await db.getClient();

  try {
    await client.query("BEGIN");

    const cliente = await obtenerClienteBase(client, clienteId);

    if (!cliente) {
      throw crearError("Cliente no encontrado", 404);
    }

    const cuentaExistente = await client.query(
      "SELECT id FROM cuentas_rut WHERE cliente_id = $1",
      [clienteId]
    );

    if (cuentaExistente.rowCount > 0) {
      throw crearError("El cliente ya tiene una cuenta RUT", 409);
    }

    const result = await client.query(
      `INSERT INTO cuentas_rut (cliente_id, numero_cuenta, saldo)
       VALUES ($1, $2, $3)
       RETURNING id, numero_cuenta AS "numeroCuenta", saldo, created_at AS "createdAt"`,
      [clienteId, payload.numeroCuenta.trim(), Number(payload.saldo)]
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw crearError(
        obtenerMensajeConstraint(error) || "El numero de cuenta RUT ya existe",
        409
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

async function agregarCuentaAhorro(clienteId, payload) {
  if (!clienteId) {
    throw crearError("Debe enviar un cliente valido", 400);
  }

  validarCuentaAhorro(payload);

  const client = await db.getClient();

  try {
    await client.query("BEGIN");

    const cliente = await obtenerClienteBase(client, clienteId);

    if (!cliente) {
      throw crearError("Cliente no encontrado", 404);
    }

    const result = await client.query(
      `INSERT INTO cuentas_ahorro (cliente_id, numero_cuenta, alias, saldo)
       VALUES ($1, $2, $3, $4)
       RETURNING id, numero_cuenta AS "numeroCuenta", alias, saldo, created_at AS "createdAt"`,
      [
        clienteId,
        payload.numeroCuenta.trim(),
        payload.alias.trim(),
        Number(payload.saldo)
      ]
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw crearError(
        obtenerMensajeConstraint(error) ||
          "El numero de cuenta de ahorro ya existe",
        409
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

async function eliminarCliente(clienteId) {
  if (!clienteId) {
    throw crearError("Debe enviar un cliente valido", 400);
  }

  const result = await db.query(
    "DELETE FROM clientes WHERE id = $1 RETURNING id",
    [clienteId]
  );

  if (result.rowCount === 0) {
    throw crearError("Cliente no encontrado", 404);
  }
}

async function eliminarCuentaRut(clienteId) {
  if (!clienteId) {
    throw crearError("Debe enviar un cliente valido", 400);
  }

  const client = await db.getClient();

  try {
    await client.query("BEGIN");

    const cuentaRut = await client.query(
      "SELECT id FROM cuentas_rut WHERE cliente_id = $1",
      [clienteId]
    );

    if (cuentaRut.rowCount === 0) {
      throw crearError("El cliente no tiene cuenta RUT", 404);
    }

    const cuentasAhorro = await client.query(
      "SELECT COUNT(*)::int AS total FROM cuentas_ahorro WHERE cliente_id = $1",
      [clienteId]
    );

    if (cuentasAhorro.rows[0].total === 0) {
      throw crearError(
        "No se puede eliminar la unica cuenta del cliente. Elimine el cliente completo si corresponde",
        400
      );
    }

    await client.query("DELETE FROM cuentas_rut WHERE cliente_id = $1", [clienteId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function eliminarCuentaAhorro(clienteId, cuentaId) {
  if (!clienteId || !cuentaId) {
    throw crearError("Debe enviar cliente y cuenta validos", 400);
  }

  const client = await db.getClient();

  try {
    await client.query("BEGIN");

    const cuentaAhorro = await client.query(
      "SELECT id FROM cuentas_ahorro WHERE id = $1 AND cliente_id = $2",
      [cuentaId, clienteId]
    );

    if (cuentaAhorro.rowCount === 0) {
      throw crearError("Cuenta de ahorro no encontrada", 404);
    }

    const cuentasAhorro = await client.query(
      "SELECT COUNT(*)::int AS total FROM cuentas_ahorro WHERE cliente_id = $1",
      [clienteId]
    );

    const cuentaRut = await client.query(
      "SELECT id FROM cuentas_rut WHERE cliente_id = $1",
      [clienteId]
    );

    const quedariaSinCuentas =
      cuentasAhorro.rows[0].total === 1 && cuentaRut.rowCount === 0;

    if (quedariaSinCuentas) {
      throw crearError(
        "No se puede eliminar la unica cuenta del cliente. Elimine el cliente completo si corresponde",
        400
      );
    }

    await client.query(
      "DELETE FROM cuentas_ahorro WHERE id = $1 AND cliente_id = $2",
      [cuentaId, clienteId]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function probarConexion() {
  await db.query("SELECT 1");
}

module.exports = {
  agregarCuentaAhorro,
  agregarCuentaRut,
  crearClienteConCuenta,
  eliminarCliente,
  eliminarCuentaAhorro,
  eliminarCuentaRut,
  obtenerClienteConCuentas,
  obtenerClientes,
  obtenerClientesConRut,
  probarConexion
};
