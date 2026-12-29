const tablaProveedores = document.getElementById("tablaProveedores");
const listaProveedores = document.getElementById("listaProveedores");

// Junta las compras a crédito por proveedor
function deudasProveedores() {
  const deudas = [];

  compras.forEach(function (compra) {
    if (compra.pago !== "A crédito") {
      return;
    }

    // Buscamos si ese proveedor ya está en la lista
    let deuda = deudas.find(function (d) {
      return d.nombre.toLowerCase() === compra.proveedor.toLowerCase();
    });
    if (!deuda) {
      deuda = { nombre: compra.proveedor, compras: [], total: 0 };
      deudas.push(deuda);
    }
    deuda.compras.push(compra);
    deuda.total += compra.total;
  });

  // Restamos los abonos, empezando por la compra más vieja
  deudas.forEach(function (deuda) {
    let abonado = abonadoA(deuda.nombre);
    deuda.total = Number((deuda.total - abonado).toFixed(2));

    const pendiente = deuda.compras.find(function (compra) {
      abonado = Number((abonado - compra.total).toFixed(2));
      return abonado < 0;
    });
    deuda.desde = pendiente ? pendiente.fecha : "";
  });

  // Solo quedan los proveedores a los que todavía se les debe
  return deudas.filter(function (deuda) {
    return deuda.total > 0;
  });
}

// Suma todo lo abonado a un proveedor
function abonadoA(nombre) {
  let suma = 0;
  abonosProveedores.forEach(function (abono) {
    if (abono.proveedor.toLowerCase() === nombre.toLowerCase()) {
      suma += abono.monto;
    }
  });
  return suma;
}

// Dibuja cuánto se le debe a cada proveedor
function mostrarProveedores() {
  tablaProveedores.innerHTML = "";
  let total = 0;

  deudasProveedores().forEach(function (deuda) {
    total += deuda.total;
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${deuda.nombre}</td>
      <td>$${deuda.total.toFixed(2)}</td>
      <td>${new Date(deuda.desde).toLocaleDateString()}</td>
    `;
    tablaProveedores.appendChild(fila);
  });

  document.getElementById("totalProveedores").textContent =
    "Total por pagar: $" + total.toFixed(2);

  llenarListaProveedores();
  llenarSelectAbono();
  mostrarAbonos();
}

// Sugiere los proveedores ya usados al registrar una compra
function llenarListaProveedores() {
  listaProveedores.innerHTML = "";
  const vistos = [];

  compras.forEach(function (compra) {
    const nombre = compra.proveedor;
    if (!nombre || vistos.includes(nombre.toLowerCase())) {
      return;
    }
    vistos.push(nombre.toLowerCase());
    const opcion = document.createElement("option");
    opcion.value = nombre;
    listaProveedores.appendChild(opcion);
  });
}
const formAbono = document.getElementById("formAbonoProveedor");
const selectAbono = document.getElementById("abonoProveedor");
const tablaAbonos = document.getElementById("tablaAbonos");

// Llena el select solo con los proveedores a los que se les debe
function llenarSelectAbono() {
  selectAbono.innerHTML = "";
  deudasProveedores().forEach(function (deuda) {
    const opcion = document.createElement("option");
    opcion.value = deuda.nombre;
    opcion.textContent = deuda.nombre + " (debes $" + deuda.total.toFixed(2) + ")";
    selectAbono.appendChild(opcion);
  });
}

// Dibuja los abonos hechos
function mostrarAbonos() {
  tablaAbonos.innerHTML = "";
  abonosProveedores.forEach(function (abono,i) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(abono.fecha).toLocaleDateString()}</td>
      <td>${abono.proveedor}</td>
      <td>$${abono.monto.toFixed(2)}</td>
      <td>${abono.origen}</td>
      <td><button class="btn-eliminar" onclick="deshacerAbono(${i})">Deshacer</button></td>
    `;
    tablaAbonos.appendChild(fila);
  });
}

// Registrar un abono
formAbono.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nombre = selectAbono.value;
  const monto = Number(document.getElementById("abonoMonto").value);
  const origen = document.getElementById("abonoOrigen").value;
  const deuda = deudasProveedores().find(function (d) {
    return d.nombre === nombre;
  });

  if (!deuda || monto > deuda.total) {
    alert("El abono no puede ser mayor que la deuda");
    return;
  }

  // Primero el dinero, igual que en las compras
  if (!pagarCompra(origen, monto, "Abono a " + nombre)) {
    return;
  }

  // Si salió de la caja, el abono y el gasto llevan la misma fecha
  let fecha = new Date().toISOString();
  if (origen !== "Dueño aparte") {
  const salidasDeHoy = cajaDeHoy().movimientos;
  const gasto = salidasDeHoy[salidasDeHoy.length - 1];
  gasto.abono = true;
  fecha = gasto.fecha;
  localStorage.setItem("cajas", JSON.stringify(cajas));
}

  abonosProveedores.push({
    fecha: fecha,
    proveedor: nombre,
    monto: monto,
    origen: origen,
    tasa: tasa
  });
  localStorage.setItem("abonosProveedores", JSON.stringify(abonosProveedores));

  formAbono.reset();
  mostrarProveedores();
});
// Deshace un abono y devuelve el dinero a la caja
function deshacerAbono(i) {
  const abono = abonosProveedores[i];

  if (!confirm("¿Deshacer el abono de $" + abono.monto.toFixed(2) + " a " + abono.proveedor + "?")) {
    return;
  }

  // Si salió de la caja, también quitamos el gasto
  if (abono.origen !== "Dueño aparte") {
    if (cajaCerrada()) {
      return;
    }
    const caja = cajaDeHoy();
    const posicion = caja ? caja.movimientos.findIndex(function (mov) {
      return mov.abono && mov.fecha === abono.fecha;
    }) : -1;

    if (posicion === -1) {
      alert("No encontré ese pago en la caja de hoy, así que no se puede deshacer.");
      return;
    }
    caja.movimientos.splice(posicion, 1);
    localStorage.setItem("cajas", JSON.stringify(cajas));
    mostrarEfectivo();
  }

  abonosProveedores.splice(i, 1);
  localStorage.setItem("abonosProveedores", JSON.stringify(abonosProveedores));
  mostrarProveedores();
}