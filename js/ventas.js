const formVenta = document.getElementById("formVenta");
const selectVenta = document.getElementById("ventaRepuesto");
const tablaVentas = document.getElementById("tablaVentas");

// Llena la lista de repuestos del formulario de venta
function llenarSelect() {
  selectVenta.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + disponibleDe(repuesto) + ")";
    opcion.disabled = disponibleDe(repuesto) <= 0;
    selectVenta.appendChild(opcion);
  });
  ponerPrecioVenta();
}
// Escribe el precio del repuesto elegido
function ponerPrecioVenta() {
  const repuesto = inventario[Number(selectVenta.value)];
    if (!repuesto) {
    document.getElementById("ventaPrecio").value = "";
    return;
  }

  // Al mayor, si el repuesto tiene ese precio; si no, al detal
  const esMayor = document.getElementById("ventaLista").value === "Al mayor";
  document.getElementById("ventaPrecio").value = esMayor && repuesto.mayor ? repuesto.mayor : repuesto.precio;
}

selectVenta.addEventListener("change", ponerPrecioVenta);

 // Calcula la ganancia de una venta
function gananciaDe(venta) {
  // Sin costo no podemos saber la ganancia
  if (!venta.costo) {
    return null;
  }
  return (venta.precio - venta.costo) * venta.cantidad;
}
// Suma la ganancia de todas las ventas de un día
function sumarGanancia(dia) {
  let ganancia = 0;
  ventas.forEach(function (venta) {
    if (new Date(venta.fecha).toDateString() === dia) {
      ganancia += gananciaDe(venta);
    }
  });
  return ganancia;
}
// Dibuja solo las ventas de HOY
function mostrarVentas() {
  tablaVentas.innerHTML = "";
  const hoy = new Date().toDateString();
  let totalHoy = 0;
  let totalHoyBs = 0;
  let gananciaHoy = 0;

  ventas.forEach(function (venta) {
    const fecha = new Date(venta.fecha);

    // Si la venta no es de hoy, la saltamos
    if (fecha.toDateString() !== hoy) {
      return;
    }

    const ganancia = gananciaDe(venta);

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${venta.nombre}${venta.trabajo ? " (" + venta.trabajo + ")" : ""}</td>
      <td>${venta.cantidad}</td>
      <td>
        $${venta.total.toFixed(2)}
        <span class="precio-bs">Bs ${(venta.total * venta.tasa).toFixed(2)}</span>
      </td>
      <td>${ganancia === null ? "-" : "$" + ganancia.toFixed(2)}</td>
    `;
    tablaVentas.appendChild(fila);

    totalHoy += venta.total;
    totalHoyBs += venta.total * venta.tasa;
    gananciaHoy += ganancia;
  });

  let mensaje = "Total vendido hoy: $" + totalHoy.toFixed(2) + "  (Bs " + totalHoyBs.toFixed(2) + ")";
  mensaje += "  |  Ganancia: $" + gananciaHoy.toFixed(2);
  document.getElementById("totalVentas").textContent = mensaje;
}

// Guarda una venta en la lista (no toca el stock)
function registrarVenta(repuesto, cantidad, precio, trabajo, pago,metodo) {
  const total = cantidad * precio;

  ventas.push({
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    precio: precio,
    costo: repuesto.costo || 0,
    total: total,
    tasa: tasa,
    trabajo: trabajo,
    porPagar: pago !== "",
    metodo: metodo
  });
  localStorage.setItem("ventas", JSON.stringify(ventas));

  // Si quedó por pagar, va a la cuenta del cliente
    if (pago !== "") {
    anotarDeuda(Number(pago), total, cantidad + " x " + repuesto.nombre);
  } else {
    anotarCobro(metodo, total, "Venta: " + cantidad + " x " + repuesto.nombre);
  }
}

// Registrar una venta
formVenta.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const i = Number(selectVenta.value);
  const cantidad = Number(document.getElementById("ventaCantidad").value);
  const repuesto = inventario[i];

  if (!repuesto) {
    return;
  }

  // No dejamos vender más de lo que hay
  if (cantidad > disponibleDe(repuesto)) {
    alert("No hay suficiente stock. Quedan " + disponibleDe(repuesto));
    return;
  }
    // No dejamos vender por debajo del mínimo
  const precio = Number(document.getElementById("ventaPrecio").value);
  if (repuesto.minimo && precio < repuesto.minimo) {
    alert("El precio mínimo es $" + repuesto.minimo.toFixed(2));
    return;
  }
    // Si es por pagar, revisamos el límite del cliente
  if (!puedeFiar(document.getElementById("ventaPago").value, cantidad * precio)) {
    return;
  }

  // Restamos del inventario
  repuesto.cantidad -= cantidad;
  anotarMovimiento(repuesto, -cantidad, "Venta");
    registrarVenta(repuesto, cantidad,precio, "",
    document.getElementById("ventaPago").value,
    document.getElementById("ventaMetodo").value);

  guardar();
  mostrarInventario();
  mostrarVentas();
  mostrarResumen();
  formVenta.reset();
  ponerPrecioVenta();
});
