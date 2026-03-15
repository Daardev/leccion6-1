const API_URL = "http://localhost:3000";

const btnListarTodos = document.getElementById("btn-listar-todos");
const btnListarRut = document.getElementById("btn-listar-rut");
const render = document.getElementById("render");
const feedback = document.getElementById("feedback");
const subtitulo = document.getElementById("subtitulo");

const formCliente = document.getElementById("form-cliente");
const clienteNombre = document.getElementById("cliente-nombre");
const clienteIdentificacion = document.getElementById("cliente-identificacion");
const clienteEmail = document.getElementById("cliente-email");
const clienteTipoCuenta = document.getElementById("cliente-tipo-cuenta");
const clienteNumeroCuenta = document.getElementById("cliente-numero-cuenta");
const clienteAlias = document.getElementById("cliente-alias");
const clienteSaldo = document.getElementById("cliente-saldo");

const formCuentaRut = document.getElementById("form-cuenta-rut");
const rutClienteId = document.getElementById("rut-cliente-id");
const rutNumeroCuenta = document.getElementById("rut-numero-cuenta");
const rutSaldo = document.getElementById("rut-saldo");

const formCuentaAhorro = document.getElementById("form-cuenta-ahorro");
const ahorroClienteId = document.getElementById("ahorro-cliente-id");
const ahorroNumeroCuenta = document.getElementById("ahorro-numero-cuenta");
const ahorroAlias = document.getElementById("ahorro-alias");
const ahorroSaldo = document.getElementById("ahorro-saldo");

let ultimoListado = "todos";
let clientesActuales = [];

function soloNumeros(valor) {
  return valor.replace(/\D/g, "");
}

function mostrarMensaje(mensaje, tipo = "ok") {
  feedback.textContent = mensaje;
  feedback.className = `feedback ${tipo}`;
}

function formatearMoneda(valor) {
  return Number(valor).toLocaleString("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0
  });
}

async function obtenerRespuestaJson(url, options = {}) {
  const respuesta = await fetch(url, options);
  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.error || "Ocurrio un error en la solicitud");
  }

  return datos;
}

async function cargarClientes(tipo = "todos") {
  const endpoint = tipo === "rut" ? "/clientes/con-rut" : "/clientes";
  const clientes = await obtenerRespuestaJson(`${API_URL}${endpoint}`);

  clientesActuales = clientes;
  ultimoListado = tipo;
  subtitulo.textContent = tipo === "rut"
    ? "Mostrando solo clientes que tienen cuenta RUT."
    : "Mostrando todos los clientes y sus relaciones con cuentas.";

  renderizarClientes(clientes);
}

function renderizarClientes(clientes) {
  if (clientes.length === 0) {
    render.innerHTML = `
      <article class="empty-state">
        <h3>No hay resultados</h3>
        <p>Agrega clientes o cuentas para comenzar a poblar la base de datos.</p>
      </article>
    `;
    return;
  }

  render.innerHTML = clientes.map((cliente) => {
    const cuentaRut = cliente.cuentaRut
      ? `
        <div class="account-card rut">
          <div class="account-meta">
            <p class="account-tag">Cuenta RUT</p>
            <strong>${cliente.cuentaRut.numeroCuenta}</strong>
            <p>Saldo: ${formatearMoneda(cliente.cuentaRut.saldo)}</p>
          </div>
          <div class="account-actions">
            <button
              type="button"
              class="danger ghost"
              data-action="eliminar-rut"
              data-cliente-id="${cliente.id}"
            >
              Eliminar cuenta RUT
            </button>
          </div>
        </div>
      `
      : `
        <div class="account-card muted">
          <div class="account-meta">
            <p class="account-tag">Cuenta RUT</p>
            <strong>No registrada</strong>
            <p>Este cliente aun no tiene cuenta RUT.</p>
          </div>
        </div>
      `;

    const cuentasAhorro = cliente.cuentasAhorro.length > 0
      ? `
        <div class="account-card ahorro-group">
          <div class="account-meta">
            <p class="account-tag">Cuentas de ahorro</p>
            <div class="savings-list">
              ${cliente.cuentasAhorro.map((cuenta) => `
                <div class="savings-item">
                  <div>
                    <strong>${cuenta.numeroCuenta}</strong>
                    <p>Alias: ${cuenta.alias}</p>
                    <p>Saldo: ${formatearMoneda(cuenta.saldo)}</p>
                  </div>
                  <button
                    type="button"
                    class="danger ghost"
                    data-action="eliminar-ahorro"
                    data-cliente-id="${cliente.id}"
                    data-cuenta-id="${cuenta.id}"
                  >
                    Eliminar ahorro
                  </button>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `
      : `
        <div class="account-card muted">
          <div class="account-meta">
            <p class="account-tag">Cuentas de ahorro</p>
            <strong>Sin cuentas</strong>
            <p>Este cliente no tiene cuentas de ahorro registradas.</p>
          </div>
        </div>
      `;

    return `
      <article class="client-card">
        <div class="client-summary">
          <div>
            <p class="client-id">Cliente #${cliente.id}</p>
            <h3>${cliente.nombre}</h3>
            <p>${cliente.identificacion}</p>
            <p>${cliente.email}</p>
          </div>
        </div>
        ${cuentaRut}
        ${cuentasAhorro}
        <div class="client-actions">
          <button
            type="button"
            class="danger"
            data-action="eliminar-cliente"
            data-cliente-id="${cliente.id}"
          >
            Eliminar cliente
          </button>
        </div>
      </article>
    `;
  }).join("");
}

function resetFormularioCliente() {
  formCliente.reset();
  clienteTipoCuenta.value = "rut";
  actualizarCampoAlias();
}

function actualizarCampoAlias() {
  const esAhorro = clienteTipoCuenta.value === "ahorro";
  clienteAlias.disabled = !esAhorro;
  clienteAlias.required = esAhorro;

  if (!esAhorro) {
    clienteAlias.value = "";
  }
}

clienteIdentificacion.addEventListener("input", () => {
  clienteIdentificacion.value = soloNumeros(clienteIdentificacion.value);
});

async function refrescarVista() {
  await cargarClientes(ultimoListado);
}

btnListarTodos.addEventListener("click", async () => {
  try {
    await cargarClientes("todos");
    mostrarMensaje("Listado completo cargado.");
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

btnListarRut.addEventListener("click", async () => {
  try {
    await cargarClientes("rut");
    mostrarMensaje("Listado de clientes con cuenta RUT cargado.");
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

clienteTipoCuenta.addEventListener("change", actualizarCampoAlias);

formCliente.addEventListener("submit", async (event) => {
  event.preventDefault();

  const rutSoloNumeros = soloNumeros(clienteIdentificacion.value.trim());

  if (!rutSoloNumeros) {
    mostrarMensaje("El RUT debe contener solo numeros.", "error");
    return;
  }

  const payload = {
    nombre: clienteNombre.value.trim(),
    identificacion: rutSoloNumeros,
    email: clienteEmail.value.trim(),
    tipoCuenta: clienteTipoCuenta.value,
    numeroCuenta: clienteNumeroCuenta.value.trim(),
    saldo: Number(clienteSaldo.value)
  };

  if (payload.tipoCuenta === "ahorro") {
    payload.alias = clienteAlias.value.trim();
  }

  try {
    const respuesta = await obtenerRespuestaJson(`${API_URL}/clientes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    resetFormularioCliente();
    await refrescarVista();
    mostrarMensaje(respuesta.mensaje);
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

formCuentaRut.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const respuesta = await obtenerRespuestaJson(
      `${API_URL}/clientes/${Number(rutClienteId.value)}/cuenta-rut`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          numeroCuenta: rutNumeroCuenta.value.trim(),
          saldo: Number(rutSaldo.value)
        })
      }
    );

    formCuentaRut.reset();
    await refrescarVista();
    mostrarMensaje(respuesta.mensaje);
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

formCuentaAhorro.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const respuesta = await obtenerRespuestaJson(
      `${API_URL}/clientes/${Number(ahorroClienteId.value)}/cuentas-ahorro`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          numeroCuenta: ahorroNumeroCuenta.value.trim(),
          alias: ahorroAlias.value.trim(),
          saldo: Number(ahorroSaldo.value)
        })
      }
    );

    formCuentaAhorro.reset();
    await refrescarVista();
    mostrarMensaje(respuesta.mensaje);
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

render.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const clienteId = Number(button.dataset.clienteId);
  const cuentaId = Number(button.dataset.cuentaId);

  try {
    if (action === "eliminar-cliente") {
      const respuesta = await obtenerRespuestaJson(`${API_URL}/clientes/${clienteId}`, {
        method: "DELETE"
      });
      await refrescarVista();
      mostrarMensaje(respuesta.mensaje);
      return;
    }

    if (action === "eliminar-rut") {
      const respuesta = await obtenerRespuestaJson(
        `${API_URL}/clientes/${clienteId}/cuenta-rut`,
        { method: "DELETE" }
      );
      await refrescarVista();
      mostrarMensaje(respuesta.mensaje);
      return;
    }

    if (action === "eliminar-ahorro") {
      const respuesta = await obtenerRespuestaJson(
        `${API_URL}/clientes/${clienteId}/cuentas-ahorro/${cuentaId}`,
        { method: "DELETE" }
      );
      await refrescarVista();
      mostrarMensaje(respuesta.mensaje);
    }
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

actualizarCampoAlias();
