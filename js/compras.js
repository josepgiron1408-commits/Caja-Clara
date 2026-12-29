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

// Saca el dinero de donde toca. Devuelve la fecha del pago, o null si no se pudo
// marca: "compra" o "abono", para saber de dónde viene el gasto de la caja
function pagarCompra(pago, total, detalle, marca) {
  const banco = bancoDeOrigen(pago);
  if (banco) {
    return pagarConBanco(banco, total, "usd", detalle);
  }

  if (pago === "Caja $" || pago === "Caja Bs") {
    const moneda = pago === "Caja $" ? "usd" : "bs";
    if (moneda === "bs" && tasa === 0) {
      alert("Primero escribe la tasa de cambio");
      return null;
    }
    const monto = moneda === "usd" ? total : Number((total * tasa).toFixed(2));
    const gasto = anotarSalidaCaja("Gasto", moneda, monto, detalle, false);
    if (!gasto) {
      return null;
    }
    gasto[marca] = true;
    localStorage.setItem("cajas", JSON.stringify(cajas));
    return gasto.fecha;
  }

  // Dueño aparte o a crédito: no se toca ni la caja ni el banco
  return new Date().toISOString();
}

// Devuelve el dinero de un pago. Da false si no se pudo
function devolverPago(origen, fecha, marca) {
  const banco = bancoDeOrigen(origen);
  if (banco) {
    devolverAlBanco(banco, fecha);
    return true;
  }

  // Si no salió de la caja, no hay nada que devolver
  if (!origen || !origen.startsWith("Caja")) {
    return true;
  }
  if (cajaCerrada()) {
    return false;
  }

  const caja = cajaDeHoy();
  const posicion = caja ? caja.movimientos.findIndex(function (mov) {
    return mov[marca] && mov.fecha === fecha;
  }) : -1;

  if (posicion === -1) {
    alert("Ese pago no está en la caja de hoy, así que no se puede deshacer.");
    return false;
  }
  caja.movimientos.splice(posicion, 1);
  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
  return true;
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

  compras.forEach(function (compra, i) {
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
      <td><button class="btn-eliminar" onclick="anularCompra(${i})">Anular</button></td>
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
    const fecha = pagarCompra(pago, total, "Compra: " + nombre, "compra");
  if (!fecha) {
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
    fecha: fecha,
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
// Anula una compra: saca los repuestos y devuelve el dinero
function anularCompra(i) {
  const compra = compras[i];
  const repuesto = inventario.find(function (r) {
    return r.nombre === compra.nombre;
  });

  // Si ya se vendieron, no se pueden sacar del inventario
  if (!repuesto || repuesto.cantidad < compra.cantidad) {
    alert("Ya no quedan suficientes en el inventario para anular esta compra.");
    return;
  }

  // Si es a crédito, no puede quedar abonado más de lo que se debe
  if (compra.pago === "A crédito") {
    const deuda = deudasProveedores().find(function (d) {
      return d.nombre.toLowerCase() === compra.proveedor.toLowerCase();
    });
    if (!deuda || deuda.total < compra.total) {
      alert("Esta compra ya tiene abonos. Primero deshazlos en Proveedores.");
      return;
    }
  }

  if (!confirm("¿Anular la compra de " + compra.cantidad + " " + compra.nombre + "?")) {
    return;
  }
  // Devolvemos el dinero a la caja o al banco
  if (!devolverPago(compra.pago, compra.fecha, "compra")) {
    return;
  }

  repuesto.cantidad -= compra.cantidad;
  anotarMovimiento(repuesto, -compra.cantidad, "Compra anulada");
  guardar();

  compras.splice(i, 1);
  localStorage.setItem("compras", JSON.stringify(compras));
  mostrarInventario();
  mostrarCompras();
  mostrarProveedores();
}