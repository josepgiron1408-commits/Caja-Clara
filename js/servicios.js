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

   const pago = document.getElementById("servicioPago").value;

   const servicio = {
    fecha: new Date().toISOString(),
    descripcion: document.getElementById("servicioDescripcion").value,
    cliente: document.getElementById("servicioCliente").value,
    total: Number(document.getElementById("servicioPrecio").value),
    tasa: tasa,
    porPagar: pago !== "",
    metodo: document.getElementById("servicioMetodo").value
   };

   servicios.push(servicio);
   localStorage.setItem("servicios", JSON.stringify(servicios));

   // Si quedó por pagar, va a la cuenta del cliente
   if (pago !== "") {
    anotarDeuda(Number(pago), servicio.total, servicio.descripcion);
   }

   mostrarServicios();
   mostrarResumen();
   formServicio.reset();
 });