const buscadorGarantia = document.getElementById("buscadorGarantia");
const tablaGarantias = document.getElementById("tablaGarantias");
const tablaReclamos = document.getElementById("tablaReclamos");

function guardarReclamos() {
  localStorage.setItem("reclamos", JSON.stringify(reclamos));
}

// Hasta qué día vale la garantía de algo vendido en una fecha
function venceGarantia(fecha) {
  const vence = new Date(fecha);
  vence.setDate(vence.getDate() + DIAS_GARANTIA);
  return vence.toLocaleDateString("sv");
}

// Junta ventas y servicios en una sola lista, con los mismos campos
function listaGarantias() {
  const piezas = ventas.map(function (venta) {
    return {
      tipo: "Pieza",
      fecha: venta.fecha,
      nombre: venta.nombre,
      cantidad: venta.cantidad,
      detalle: venta.cantidad + " x " + venta.nombre + (venta.trabajo ? " (" + venta.trabajo + ")" : ""),
      cliente:venta.cliente || ""
    };
  });

  const trabajos = servicios.map(function (servicio) {
    return {
      tipo: "Trabajo",
      fecha: servicio.fecha,
      detalle: servicio.descripcion,
      cliente: servicio.cliente || ""
    };
  });

  return piezas.concat(trabajos);
}

// Las que siguen vigentes y coinciden con lo que escribiste
function garantiasVigentes() {
  const texto = buscadorGarantia.value.trim().toLowerCase();
  const vigentes = listaGarantias().filter(function (garantia) {
    const donde = (garantia.detalle + " " + garantia.cliente).toLowerCase();
    return diasPara(venceGarantia(garantia.fecha)) >= 0 && donde.includes(texto);
  });

  // Primero lo más reciente
  return vigentes.sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha);
  });
}

// Dibuja las garantías vigentes
function mostrarGarantias() {
  tablaGarantias.innerHTML = "";

  garantiasVigentes().forEach(function (garantia, i) {
    const vence = venceGarantia(garantia.fecha);
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(garantia.fecha).toLocaleDateString()}</td>
      <td>${garantia.tipo}</td>
      <td>${garantia.detalle}</td>
      <td>${garantia.cliente || "-"}</td>
      <td>${textoVence(diasPara(vence))}</td>
      <td><button class="btn-mini" onclick="reclamar(${i})">Reclamo</button></td>
    `;
    tablaGarantias.appendChild(fila);
  });

  mostrarReclamos();
}

// Anota que el cliente volvió con un problema
function reclamar(i) {
  const garantia = garantiasVigentes()[i];
  const problema = prompt("¿Qué problema tiene? " + garantia.detalle);

  // Cancelar da null, y vacío no sirve
  if (!problema || problema.trim() === "") {
    return;
  }

  reclamos.push({
    fecha: new Date().toISOString(),
    garantia: garantia,
    problema: problema.trim(),
    estado: "Pendiente",
    costo: 0
  });
  guardarReclamos();
  mostrarReclamos();
}

// Dibuja los reclamos: el más nuevo arriba
function mostrarReclamos() {
  tablaReclamos.innerHTML = "";
  let totalCosto = 0;

  reclamos.forEach(function (reclamo, i) {
    totalCosto += reclamo.costo;

    let botones = "";
    if (reclamo.estado === "Pendiente") {
      if (reclamo.garantia.tipo === "Pieza") {
        botones += `<button class="btn-mini" onclick="cambiarPieza(${i})">Cambiar pieza</button>`;
      }
      botones += `<button class="btn-mini" onclick="cerrarReclamo(${i}, 'Reparado')">Reparado</button>`;
      botones += `<button class="btn-mini" onclick="cerrarReclamo(${i}, 'No procede')">No procede</button>`;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(reclamo.fecha).toLocaleDateString()}</td>
      <td>${reclamo.garantia.detalle}</td>
      <td>${reclamo.garantia.cliente || "-"}</td>
      <td>${reclamo.problema}</td>
      <td>${reclamo.estado} ${botones}</td>
      <td>${textoMonto(reclamo.costo, "usd")}</td>
    `;
    tablaReclamos.prepend(fila);
  });

  document.getElementById("totalReclamos").textContent =
    "Costo de las garantías: " + textoMonto(totalCosto, "usd");
}

// Cierra un reclamo sin mover el inventario
function cerrarReclamo(i, estado) {
  if (!confirm("¿Cerrar el reclamo como \"" + estado + "\"?")) {
    return;
  }
  reclamos[i].estado = estado;
  guardarReclamos();
  mostrarReclamos();
}

// Entrega una pieza nueva sin cobrarla: RESTA del inventario
function cambiarPieza(i) {
  const reclamo = reclamos[i];
  const garantia = reclamo.garantia;
  const repuesto = inventario.find(function (r) {
    return r.nombre === garantia.nombre;
  });

  if (!repuesto) {
    alert("Esa pieza no está en el inventario. Cómprala primero.");
    return;
  }

  const cantidad = Number(prompt("¿Cuántas se cambian? Se vendieron " + garantia.cantidad, 1));
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > garantia.cantidad) {
    return;
  }

  if (cantidad > disponibleDe(repuesto)) {
    alert("No hay suficiente stock. Quedan " + disponibleDe(repuesto));
    return;
  }

  repuesto.cantidad -= cantidad;
  anotarMovimiento(repuesto, -cantidad, "Garantía", reclamo.problema);
  guardar();
  mostrarInventario();

  reclamo.estado = "Pieza cambiada (" + cantidad + ")";
  reclamo.costo = Number((cantidad * (repuesto.costo || 0)).toFixed(2));
  guardarReclamos();
  mostrarReclamos();
}

buscadorGarantia.addEventListener("input", mostrarGarantias);

// Al entrar a la sección, actualizamos la lista
document.querySelector('nav button[data-ir="garantias"]').addEventListener("click", mostrarGarantias);

mostrarGarantias();
