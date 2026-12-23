const formCliente = document.getElementById("formCliente");
const formMovimiento = document.getElementById("formMovimiento");
const selectCliente = document.getElementById("movimientoCliente");
const tablaClientes = document.getElementById("tablaClientes");
const tablaMovimientos = document.getElementById("tablaMovimientos");

function guardarClientes() {
  localStorage.setItem("clientes", JSON.stringify(clientes));
}

// Lo que debe un cliente: suma las deudas y resta los abonos
function saldoDe(cliente) {
  let saldo = 0;
  cliente.movimientos.forEach(function (mov) {
    if (mov.tipo === "Deuda") {
      saldo += mov.monto;
    } else {
      saldo -= mov.monto;
    }
  });
  return Number(saldo.toFixed(2));
}

// Convierte el saldo en palabras
function textoSaldo(saldo) {
  if (saldo > 0) {
    return "Debe $" + saldo.toFixed(2);
  }
  if (saldo < 0) {
    return "A favor $" + (-saldo).toFixed(2);
  }
  return "Al día";
}

// Anota una deuda en la cuenta de un cliente
function anotarDeuda(i, monto, detalle) {
  clientes[i].movimientos.push({
    fecha: new Date().toISOString(),
    tipo: "Deuda",
    monto: monto,
    detalle: detalle,
    tasa: tasa
  });
  guardarClientes();
  mostrarClientes();
}

// Llena los select de pago: "Pagado" o "Por pagar" de cada cliente
function llenarSelectPago() {
  document.querySelectorAll(".select-pago").forEach(function (select) {
    select.innerHTML = '<option value="">Pagado</option>';
    clientes.forEach(function (cliente, i) {
      const opcion = document.createElement("option");
      opcion.value = i;
      opcion.textContent = "Por pagar: " + cliente.nombre;
      select.appendChild(opcion);
    });
  });
}

// Dibuja la lista de clientes y llena el select
function mostrarClientes() {
  const elegido = selectCliente.value;
  tablaClientes.innerHTML = "";
  selectCliente.innerHTML = "";
  let totalDeudas = 0;

  clientes.forEach(function (cliente, i) {
    const saldo = saldoDe(cliente);
    if (saldo > 0) {
      totalDeudas += saldo;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${cliente.nombre}</td>
      <td>${cliente.telefono || "-"}</td>
      <td>${textoSaldo(saldo)}</td>
      <td><button class="btn-mini" onclick="verCliente(${i})">Ver</button></td>
    `;
    tablaClientes.appendChild(fila);

    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = cliente.nombre;
    selectCliente.appendChild(opcion);
  });

  // Dejamos elegido el mismo cliente de antes
  if (elegido !== "") {
    selectCliente.value = elegido;
  }
  
    llenarSelectPago();

  document.getElementById("totalDeudas").textContent =
    "Total por cobrar: $" + totalDeudas.toFixed(2);
}

// Muestra los movimientos de un cliente
function verCliente(i) {
  const cliente = clientes[i];
  tablaMovimientos.innerHTML = "";

  cliente.movimientos.forEach(function (mov) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(mov.fecha).toLocaleDateString()}</td>
      <td>${mov.tipo}</td>
      <td>${mov.detalle || "-"}</td>
      <td>$${mov.monto.toFixed(2)}</td>
    `;
    tablaMovimientos.appendChild(fila);
  });

  document.getElementById("tituloCliente").textContent = "Cuenta de " + cliente.nombre;
  document.getElementById("saldoCliente").textContent = textoSaldo(saldoDe(cliente));
  document.getElementById("detalleCliente").hidden = false;
}

// Agregar un cliente
formCliente.addEventListener("submit", function (evento) {
  evento.preventDefault();

  clientes.push({
    nombre: document.getElementById("clienteNombre").value,
    telefono: document.getElementById("clienteTelefono").value,
    movimientos: []
  });

  guardarClientes();
  mostrarClientes();
  formCliente.reset();
});

// Registrar una deuda o un abono
formMovimiento.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const i = Number(selectCliente.value);

  clientes[i].movimientos.push({
    fecha: new Date().toISOString(),
    tipo: document.getElementById("movimientoTipo").value,
    monto: Number(document.getElementById("movimientoMonto").value),
    detalle: document.getElementById("movimientoDetalle").value,
    metodo: document.getElementById("movimientoMetodo").value,
    tasa: tasa
  });

  guardarClientes();
  formMovimiento.reset();
  selectCliente.value = i;
  mostrarClientes();
  verCliente(i);
  mostrarResumen();
  mostrarHistorial();
});