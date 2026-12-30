const formSalida = document.getElementById("formSalida");
const selectSalida = document.getElementById("salidaRepuesto");
const selectMotivo = document.getElementById("salidaMotivo");
const inputDetalle = document.getElementById("salidaDetalle");
const selectSalidaPago = document.getElementById("salidaPago");
const selectSalidaMetodo = document.getElementById("salidaMetodo");
const tablaSalidas = document.getElementById("tablaSalidas");

// Llena la lista de repuestos del formulario de salida
function llenarSelectSalida() {
  selectSalida.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + disponibleDe(repuesto) + ")";
    opcion.disabled = disponibleDe(repuesto) <= 0;
    selectSalida.appendChild(opcion);
  });
}

function guardarSalidas() {
  localStorage.setItem("salidas", JSON.stringify(salidas));
}

// Cuántos faltan por volver de un préstamo
function pendienteDe(salida) {
  if (salida.motivo !== "Préstamo" || salida.devuelto) {
    return 0;
  }
  return salida.cantidad - (salida.devueltos || 0) - (salida.vendidos || 0);
}

// Dibuja las salidas de HOY y los préstamos que no se han cerrado
function mostrarSalidas() {
  tablaSalidas.innerHTML = "";
  const hoy = new Date().toDateString();
  const estados = { "Servicio": "Cobrado", "Préstamo": "Cerrado", "Daño": "Perdido" };

  salidas.forEach(function (salida, i) {
    const fecha = new Date(salida.fecha);
    const pendiente = pendienteDe(salida);

    if (fecha.toDateString() !== hoy && pendiente === 0) {
      return;
    }

    let estado = estados[salida.motivo];
    if (pendiente > 0) {
      estado = `Faltan ${pendiente}
        <button class="btn-mini" onclick="devolver(${i})">Devolver</button>
        <button class="btn-mini" onclick="venderPrestamo(${i})">Vender</button>`;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleDateString()}</td>
      <td>${salida.cantidad} x ${salida.nombre}</td>
      <td>${salida.motivo}</td>
      <td>${salida.detalle}</td>
      <td>${estado}</td>
    `;
    tablaSalidas.appendChild(fila);
  });
}

// Registrar una salida
formSalida.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const repuesto = inventario[Number(selectSalida.value)];
  const cantidad = Number(document.getElementById("salidaCantidad").value);

  if (!repuesto) {
    return;
  }

  if (cantidad > disponibleDe(repuesto)) {
    alert("No hay suficiente stock. Quedan " + disponibleDe(repuesto));
    return;
  }
    // Un repuesto para un servicio se cobra: revisamos el límite del cliente
  if (selectMotivo.value === "Servicio" &&
      !puedeFiar(selectSalidaPago.value, cantidad * repuesto.precio)) {
    return;
  }

  // La salida RESTA del inventario
  repuesto.cantidad -= cantidad;
  anotarMovimiento(repuesto, -cantidad, selectMotivo.value, inputDetalle.value);

  salidas.push({
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    motivo: selectMotivo.value,
    detalle: inputDetalle.value,
    costo: repuesto.costo || 0,
    precio: repuesto.precio,
    devueltos: 0,
    vendidos: 0
  });

  // Si fue para un servicio, se le cobra al cliente: es una venta
  if (selectMotivo.value === "Servicio") {
    registrarVenta(repuesto, cantidad, repuesto.precio, inputDetalle.value,
      selectSalidaPago.value, selectSalidaMetodo.value);
  }

  terminarSalida();
  formSalida.reset();
});

// Guarda y redibuja todo después de cambiar una salida
function terminarSalida() {
  guardarSalidas();
  guardar();
  mostrarInventario();
  mostrarSalidas();
  mostrarVentas();
  mostrarResumen();
  mostrarHistorial();
}

// Vuelve una parte o todo el préstamo: SUMA al inventario
function devolver(i) {
  const salida = salidas[i];
  const pendiente = pendienteDe(salida);
  const cantidad = Number(prompt("¿Cuántos devolvió? Faltan " + pendiente, pendiente));

  // Cancelar da 0, y 0 no es una cantidad válida
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > pendiente) {
    return;
  }

  const repuesto = inventario.find(function (r) {
    return r.nombre === salida.nombre;
  });

  if (!repuesto) {
    alert("Ese repuesto ya no está en el inventario");
    return;
  }

  repuesto.cantidad += cantidad;
  salida.devueltos = (salida.devueltos || 0) + cantidad;
  anotarMovimiento(repuesto, cantidad, "Devolución", salida.detalle);
  terminarSalida();
}

// Se quedaron con lo prestado: pasa a ser una venta
// El stock no cambia, porque ya se restó al prestar
function venderPrestamo(i) {
  const salida = salidas[i];
  const pendiente = pendienteDe(salida);
  const pago = selectSalidaPago.selectedOptions[0].textContent;

  const pregunta = "Vender " + pendiente + " x " + salida.nombre
    + " a $" + salida.precio.toFixed(2) + " cada uno.\n"
    + pago + (selectSalidaPago.value === "" ? " - " + selectSalidaMetodo.value : "")
    + "\n(El pago se cambia en el formulario de arriba)";

  if (!confirm(pregunta)) {
    return;
  }
    if (!puedeFiar(selectSalidaPago.value, pendiente * salida.precio)) {
    return;
  }

  registrarVenta(salida, pendiente, salida.precio, salida.detalle,
    selectSalidaPago.value, selectSalidaMetodo.value);
  salida.vendidos = (salida.vendidos || 0) + pendiente;
  terminarSalida();
}