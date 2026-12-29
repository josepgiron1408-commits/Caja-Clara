const formCompra = document.getElementById("formCompra");
const selectCompra = document.getElementById("compraRepuesto");
const inputCosto = document.getElementById("compraCosto");
const inputGanancia = document.getElementById("compraGanancia");
const inputPrecioVenta = document.getElementById("compraPrecioVenta");
const tablaCompras = document.getElementById("tablaCompras");
const inputNombreNuevo = document.getElementById("compraNombre");
const selectCategoriaNueva = document.getElementById("compraCategoria");

const selectPagoCompra = document.getElementById("compraPago");
const inputProveedor = document.getElementById("compraProveedor");

// A crédito, el proveedor es obligatorio: hay que saber a quién se le debe
function revisarPagoCompra() {
  const esCredito = selectPagoCompra.value === "A crédito";
  inputProveedor.required = esCredito;
  inputProveedor.placeholder = esCredito ? "Proveedor (obligatorio)" : "Proveedor (opcional)";
}

selectPagoCompra.addEventListener("change", revisarPagoCompra);

// Saca el dinero de la caja. Devuelve false si no se pudo
function pagarCompra(pago, total, detalle) {
  if (pago === "Caja $") {
    return Boolean(anotarSalidaCaja("Gasto", "usd", total, detalle, false));
  }
  if (pago === "Caja Bs") {
    if (tasa === 0) {
      alert("Primero escribe la tasa de cambio");
      return false;
    }
    const totalBs = Number((total * tasa).toFixed(2));
    return Boolean(anotarSalidaCaja("Gasto", "bs", totalBs, detalle, false));
  }
  return true; // Dueño aparte o a crédito: la caja no se toca
}

// Llena la lista de repuestos del formulario de compra
function llenarSelectCompra() {
  selectCompra.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (hay " + repuesto.cantidad + ")";
    selectCompra.appendChild(opcion);
  });

  // Última opción: un repuesto que todavía no existe
  const opcionNuevo = document.createElement("option");
  opcionNuevo.value = "nuevo";
  opcionNuevo.textContent = "+ Repuesto nuevo";
  selectCompra.appendChild(opcionNuevo);

  mostrarCamposNuevo();
}

// Muestra nombre y categoría solo si es un repuesto nuevo
function mostrarCamposNuevo() {
  const esNuevo = selectCompra.value === "nuevo";
  inputNombreNuevo.hidden = !esNuevo;
  inputNombreNuevo.required = esNuevo;
  selectCategoriaNueva.hidden = !esNuevo;
}

selectCompra.addEventListener("change", mostrarCamposNuevo);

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
      <td>${compra.proveedor || "-"}</td>
      <td>${compra.cantidad}</td>
      <td>$${compra.costo.toFixed(2)}</td>
      <td>
        $${compra.total.toFixed(2)}
        <span class="precio-bs">Bs ${(compra.total * compra.tasa).toFixed(2)}</span>
      </td>
      <td>${compra.pago || "-"}</td>
    `;
    tablaCompras.appendChild(fila);
  });

  document.getElementById("totalCompras").textContent =
    "Total comprado hoy: " + formato(sumarHoy(compras));
}

// Al escribir el costo o el %, se recalcula el precio
inputCosto.addEventListener("input", sugerirPrecio);
inputGanancia.addEventListener("input", sugerirPrecio);
// Al revés: si escribes el precio, se calcula el %
inputPrecioVenta.addEventListener("input", function () {
  const costo = Number(inputCosto.value);
  const precio = Number(inputPrecioVenta.value);
  if (costo > 0) {
    inputGanancia.value = ((precio - costo) / costo * 100).toFixed(2);
  }
});

// Porcentaje general: con él empieza cada compra
const inputGananciaGeneral = document.getElementById("gananciaGeneral");
inputGananciaGeneral.value = gananciaGeneral;
inputGanancia.value = gananciaGeneral;

inputGananciaGeneral.addEventListener("input", function () {
  gananciaGeneral = Number(inputGananciaGeneral.value) || 100;
  localStorage.setItem("gananciaGeneral", gananciaGeneral);
  inputGanancia.value = gananciaGeneral;
});

// Registrar una compra
formCompra.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const cantidad = Number(document.getElementById("compraCantidad").value);
  const costo = Number(inputCosto.value);
  const total = Number((cantidad * costo).toFixed(2));
  const pago = selectPagoCompra.value;
  const proveedor = inputProveedor.value.trim();
  const esNuevo = selectCompra.value === "nuevo";
  const nombre = esNuevo ? inputNombreNuevo.value : inventario[Number(selectCompra.value)].nombre;

  if (pago === "A crédito" && proveedor === "") {
    alert("Escribe el proveedor");
    return;
  }

  // Primero el dinero: si no se puede pagar, no tocamos el inventario
  if (!pagarCompra(pago, total, "Compra: " + nombre)) {
    return;
  }

  let repuesto;
  if (selectCompra.value === "nuevo") {
    // Lo creamos en 0; la compra le suma la cantidad abajo
    repuesto = {
      nombre: inputNombreNuevo.value,
      categoria: selectCategoriaNueva.value,
      cantidad: 0,
      precio: 0
    };
    inventario.push(repuesto);
  } else {
    repuesto = inventario[Number(selectCompra.value)];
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
    proveedor: proveedor,
    costo: costo,
    total: total,
    pago : pago,
    tasa: tasa
  });
  localStorage.setItem("compras", JSON.stringify(compras));

  anotarMovimiento(repuesto, cantidad, "Compra");
  guardar();
  mostrarInventario();
  mostrarCompras();
  mostrarProveedores();
  formCompra.reset();
  inputGanancia.value = gananciaGeneral;
  mostrarCamposNuevo();
  revisarPagoCompra();
});