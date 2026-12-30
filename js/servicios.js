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
      <td>${textoTecnicos(servicio.tecnicos)}</td>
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
    mostrarNomina();
}
// Guarda un servicio en la lista (sirve para el formulario y los presupuestos)
function registrarServicio(descripcion, cliente, total, pago, metodo,elegidos) {
  servicios.push({
    fecha: new Date().toISOString(),
    descripcion: descripcion,
    cliente: cliente,
    total: total,
    tasa: tasa,
    porPagar: pago !== "",
    metodo: metodo,
    tecnicos: repartirComision(total, elegidos)
  });

  localStorage.setItem("servicios", JSON.stringify(servicios));

  // Si quedó por pagar, va a la cuenta del cliente
    if (pago !== "") {
    anotarDeuda(Number(pago), total, descripcion);
  } else {
    anotarCobro(metodo, total, "Servicio: " + descripcion);
  }
}

// Registrar un servicio (no toca el inventario)
formServicio.addEventListener("submit", function (evento) {
  evento.preventDefault();
  
  // Si no se puede fiar, paramos todo: la agenda tampoco lo marca como hecho
  if (!puedeFiar(document.getElementById("servicioPago").value,
      Number(document.getElementById("servicioPrecio").value))) {
    evento.stopImmediatePropagation();
    return;
  }

  registrarServicio(
    document.getElementById("servicioDescripcion").value,
    document.getElementById("servicioCliente").value,
    Number(document.getElementById("servicioPrecio").value),
    document.getElementById("servicioPago").value,
    document.getElementById("servicioMetodo").value,
    tecnicosElegidos("servicioTecnicos")
  );

  mostrarServicios();
  mostrarResumen();
  formServicio.reset();
});