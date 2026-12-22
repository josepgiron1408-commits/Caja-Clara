// 1. Buscamos los elementos de la página por su id
const formVenta = document.getElementById("formVenta");
const selectVenta = document.getElementById("ventaRepuesto");
const tablaVentas = document.getElementById("tablaVentas");
const formServicio = document.getElementById("formServicio");
const tablaServicios = document.getElementById("tablaServicios");

// Llena la lista de repuestos del formulario de venta
function llenarSelect() {
  selectVenta.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + repuesto.cantidad + ")";
        if (repuesto.cantidad === 0) {
      opcion.disabled = true;
    }
    selectVenta.appendChild(opcion);
  });
}
// Dibuja solo las ventas de HOY
function mostrarVentas() {
  tablaVentas.innerHTML = "";
  const hoy = new Date().toDateString();
  let totalHoy = 0;
  let totalHoyBs = 0;

  ventas.forEach(function (venta) {
    const fecha = new Date(venta.fecha);

    // Si la venta no es de hoy, la saltamos
    if (fecha.toDateString() !== hoy) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${venta.nombre}</td>
      <td>${venta.cantidad}</td>
      <td>
        $${venta.total.toFixed(2)}
        <span class="precio-bs">Bs ${(venta.total * venta.tasa).toFixed(2)}</span>
      </td>
    `;
    totalHoy += venta.total;
    tablaVentas.appendChild(fila);
    totalHoyBs += venta.total*venta.tasa;
  });

  let mensaje = "Total vendido hoy: $" + totalHoy.toFixed(2) + "  (Bs " + totalHoyBs.toFixed(2) + ")";
  document.getElementById("totalVentas").textContent = mensaje;
}

// Dibuja solo los servicios de HOY
function mostrarServicios() {
  tablaServicios.innerHTML = "";
  const hoy = new Date().toDateString();
  let totalHoy = 0;
  let totalHoyBs = 0;

  servicios.forEach(function (servicio) {
    const fecha = new Date(servicio.fecha);

    if (fecha.toDateString() !== hoy) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${servicio.descripcion}</td>
      <td>${servicio.cliente || "-"}</td>
      <td>
        $${servicio.total.toFixed(2)}
        <span class="precio-bs">Bs ${(servicio.total * servicio.tasa).toFixed(2)}</span>
      </td>
    `;
    tablaServicios.appendChild(fila);
    totalHoy += servicio.total;
    totalHoyBs += servicio.total * servicio.tasa;
  });

  document.getElementById("totalServicios").textContent =
    "Total servicios hoy: $" + totalHoy.toFixed(2) + "  (Bs " + totalHoyBs.toFixed(2) + ")";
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
  if (cantidad > repuesto.cantidad) {
    alert("No hay suficiente stock. Quedan " + repuesto.cantidad);
    return;
  }

  // Restamos del inventario
  repuesto.cantidad -= cantidad;

  // Guardamos la venta
  const venta = {
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    precio: repuesto.precio,
    total: cantidad * repuesto.precio,
    tasa: tasa
  };
  ventas.push(venta);
  localStorage.setItem("ventas", JSON.stringify(ventas));

  guardar();
  mostrarInventario();
  mostrarVentas();
  mostrarResumen();
  formVenta.reset();
});

// Registrar un servicio (no toca el inventario)
formServicio.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const servicio = {
    fecha: new Date().toISOString(),
    descripcion: document.getElementById("servicioDescripcion").value,
    cliente: document.getElementById("servicioCliente").value,
    total: Number(document.getElementById("servicioPrecio").value),
    tasa: tasa
  };

  servicios.push(servicio);
  localStorage.setItem("servicios", JSON.stringify(servicios));

  mostrarServicios();
  mostrarResumen();
  formServicio.reset();
});
// Suma lo de HOY de cualquier lista (ventas o servicios)
function sumarHoy(lista) {
  const hoy = new Date().toDateString();
  let usd = 0;
  let bs = 0;

  lista.forEach(function (item) {
    if (new Date(item.fecha).toDateString() === hoy) {
      usd += item.total;
      bs += item.total * item.tasa;
    }
  });

  return { usd: usd, bs: bs };
}
 
// Dibuja el resumen del día
function mostrarResumen() {
  const repuestos = sumarHoy(ventas);
  const serv = sumarHoy(servicios);
  const total = { usd: repuestos.usd + serv.usd, bs: repuestos.bs + serv.bs };

  document.getElementById("resumenRepuestos").textContent = formato(repuestos);
  document.getElementById("resumenServicios").textContent = formato(serv);
  document.getElementById("resumenTotal").textContent = formato(total);
}

// 7. Al abrir la página, mostramos lo que ya estaba guardado
mostrarInventario();
mostrarVentas();
mostrarServicios();
mostrarResumen();
llenarSelect();