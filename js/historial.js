const inputFecha = document.getElementById("historialFecha");
const tablaHistorial = document.getElementById("tablaHistorial");
const totalHistorial = document.getElementById("totalHistorial");

// Agrega una fila a la tabla (sirve para ventas y servicios)
function agregarFila(item, tipo, detalle) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
    <td>${new Date(item.fecha).toLocaleTimeString()}</td>
    <td>${tipo}</td>
    <td>${detalle}${item.porPagar ? " - por pagar" : ""}</td>
    <td>
      $${item.total.toFixed(2)}
      <span class="precio-bs">Bs ${(item.total * item.tasa).toFixed(2)}</span>
    </td>
  `;
    tablaHistorial.appendChild(fila);
}

// Dibuja todo lo que pasó en la fecha elegida
function mostrarHistorial() {
    tablaHistorial.innerHTML = "";
    document.getElementById("tablaStock").innerHTML = "";
    totalHistorial.textContent = "";

    // Si no hay fecha elegida, no hacemos nada
    if (inputFecha.value === "") {
        return;
    }

    const dia = new Date(inputFecha.value + "T00:00:00").toDateString();
    const total = { usd: 0, bs: 0 };

    ventas.forEach(function (venta) {
        if (new Date(venta.fecha).toDateString() === dia) {
            agregarFila(venta, "Venta", venta.cantidad + " x " + venta.nombre);
            total.usd += venta.total;
            total.bs += venta.total * venta.tasa;
        }
    });

    servicios.forEach(function (servicio) {
        if (new Date(servicio.fecha).toDateString() === dia) {
            let detalle = servicio.descripcion;

            // Solo agregamos el cliente si lo escribieron
            if (servicio.cliente) {
                detalle += " (" + servicio.cliente + ")";
            }

            agregarFila(servicio, "Servicio", detalle);
            total.usd += servicio.total;
            total.bs += servicio.total * servicio.tasa;
        }
    })
        mostrarMovimientos(dia);
        listaAbonos().forEach(function (abono) {
        if (new Date(abono.fecha).toDateString() === dia) {
            agregarFila(abono, "Abono", abono.detalle);
        }
    });

    totalHistorial.textContent = "Vendido: " + formato(total)
    + "  |  Entró en caja: " + formato(cajaDelDia(dia))
    + "  |  Ganancia en repuestos: $" + sumarGanancia(dia).toFixed(2);
   
}

// Se redibuja al elegir fecha y al registrar algo nuevo
inputFecha.addEventListener("change", mostrarHistorial);
formVenta.addEventListener("submit", mostrarHistorial);
formServicio.addEventListener("submit", mostrarHistorial);