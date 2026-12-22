// 1. Buscamos los elementos de la página por su id

const formServicio = document.getElementById("formServicio");
const tablaServicios = document.getElementById("tablaServicios");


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