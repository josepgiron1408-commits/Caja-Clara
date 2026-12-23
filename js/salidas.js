 const formSalida = document.getElementById("formSalida");
const selectSalida = document.getElementById("salidaRepuesto");
const selectMotivo = document.getElementById("salidaMotivo");
const inputDetalle = document.getElementById("salidaDetalle");
const tablaSalidas = document.getElementById("tablaSalidas");

// Llena la lista de repuestos del formulario de salida
function llenarSelectSalida() {
  selectSalida.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + repuesto.cantidad + ")";
    opcion.disabled = repuesto.cantidad === 0;
    selectSalida.appendChild(opcion);
  });
}

function guardarSalidas() {
  localStorage.setItem("salidas", JSON.stringify(salidas));
}

// Dibuja las salidas de HOY y los préstamos que no han vuelto
function mostrarSalidas() {
  tablaSalidas.innerHTML = "";
  const hoy = new Date().toDateString();

  salidas.forEach(function (salida, i) {
    const fecha = new Date(salida.fecha);
    const esDeHoy = fecha.toDateString() === hoy;
    const pendiente = salida.motivo === "Préstamo" && !salida.devuelto;

    // Saltamos lo que no es de hoy, menos los préstamos pendientes
    if (!esDeHoy && !pendiente) {
      return;
    }

    let estado = "Usado";
    if (pendiente) {
      estado = `<button class="btn-mini" onclick="devolver(${i})">Devolver</button>`;
    } else if (salida.devuelto) {
      estado = "Devuelto";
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

  if (cantidad > repuesto.cantidad) {
    alert("No hay suficiente stock. Quedan " + repuesto.cantidad);
    return;
  }

  // La salida RESTA del inventario
  repuesto.cantidad -= cantidad;

  salidas.push({
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    motivo: selectMotivo.value,
    detalle: inputDetalle.value,
    costo: repuesto.costo || 0,
    precio: repuesto.precio,
    devuelto: false
  });

  // Si fue para un servicio, se le cobra al cliente: es una venta
  if (selectMotivo.value === "Servicio") {
    registrarVenta(repuesto, cantidad, repuesto.precio, inputDetalle.value,
    document.getElementById("salidaPago").value,
    document.getElementById("salidaMetodo").value);
    mostrarVentas();
    mostrarResumen();
  }

  guardarSalidas();
  guardar();
  mostrarInventario();
  mostrarSalidas();
  mostrarHistorial();
  formSalida.reset();
});
  
// Un préstamo que vuelve: SUMA otra vez al inventario
function devolver(i) {
  const salida = salidas[i];
  const repuesto = inventario.find(function (r) {
    return r.nombre === salida.nombre;
  });

  if (!repuesto) {
    alert("Ese repuesto ya no está en el inventario");
    return;
  }

  repuesto.cantidad += salida.cantidad;
  salida.devuelto = true;

  guardarSalidas();
  guardar();
  mostrarInventario();
  mostrarSalidas();
}