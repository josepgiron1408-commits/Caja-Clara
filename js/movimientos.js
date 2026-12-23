// Anota todo lo que entra (+) o sale (-) del inventario
// Se llama DESPUÉS de cambiar la cantidad del repuesto
function anotarMovimiento(repuesto, cantidad, motivo, detalle) {
  movimientos.push({
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    motivo: motivo,
    detalle: detalle || "",
    quedan: repuesto.cantidad
  });
  localStorage.setItem("movimientos", JSON.stringify(movimientos));
  mostrarHistorial();
}

// Dibuja los movimientos de un día (lo usa el historial)
function mostrarMovimientos(dia) {
  const tablaStock = document.getElementById("tablaStock");
  tablaStock.innerHTML = "";

  movimientos.forEach(function (mov) {
    const fecha = new Date(mov.fecha);
    if (fecha.toDateString() !== dia) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${mov.nombre}</td>
      <td>${mov.motivo}${mov.detalle ? " (" + mov.detalle + ")" : ""}</td>
      <td>${mov.cantidad > 0 ? "+" : ""}${mov.cantidad}</td>
      <td>${mov.quedan}</td>
    `;
    tablaStock.appendChild(fila);
  });
}