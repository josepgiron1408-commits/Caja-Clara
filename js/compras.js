const formCompra = document.getElementById("formCompra");
const selectCompra = document.getElementById("compraRepuesto");
const inputCosto = document.getElementById("compraCosto");
const inputGanancia = document.getElementById("compraGanancia");
const inputPrecioVenta = document.getElementById("compraPrecioVenta");
const tablaCompras = document.getElementById("tablaCompras");

// Llena la lista de repuestos del formulario de compra
function llenarSelectCompra() {
  selectCompra.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (hay " + repuesto.cantidad + ")";
    selectCompra.appendChild(opcion);
  });
}

// Calcula el precio de venta con el costo y el % de ganancia
function sugerirPrecio() {
  const costo = Number(inputCosto.value);
  const ganancia = Number(inputGanancia.value);
  const precio = costo + costo * ganancia / 100;
  inputPrecioVenta.value = precio.toFixed(2);
}

// Dibuja solo las compras de HOY
function mostrarCompras() {
  tablaCompras.innerHTML = "";
  const hoy = new Date().toDateString();

  compras.forEach(function (compra) {
    const fecha = new Date(compra.fecha);

    if (fecha.toDateString() !== hoy) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${compra.nombre}</td>
      <td>${compra.cantidad}</td>
      <td>$${compra.costo.toFixed(2)}</td>
      <td>
        $${compra.total.toFixed(2)}
        <span class="precio-bs">Bs ${(compra.total * compra.tasa).toFixed(2)}</span>
      </td>
    `;
    tablaCompras.appendChild(fila);
  });

  document.getElementById("totalCompras").textContent =
    "Total comprado hoy: " + formato(sumarHoy(compras));
}

// Al escribir el costo o el %, se recalcula el precio
inputCosto.addEventListener("input", sugerirPrecio);
inputGanancia.addEventListener("input", sugerirPrecio);

// Registrar una compra
formCompra.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const repuesto = inventario[Number(selectCompra.value)];
  const cantidad = Number(document.getElementById("compraCantidad").value);
  const costo = Number(inputCosto.value);

  if (!repuesto) {
    return;
  }

  // La compra SUMA al inventario y actualiza costo y precio
  repuesto.cantidad += cantidad;
  repuesto.costo = costo;
  repuesto.precio = Number(inputPrecioVenta.value);

  // Guardamos la compra
  compras.push({
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    costo: costo,
    total: cantidad * costo,
    tasa: tasa
  });
  localStorage.setItem("compras", JSON.stringify(compras));

  guardar();
  mostrarInventario();
  mostrarCompras();
  formCompra.reset();
});