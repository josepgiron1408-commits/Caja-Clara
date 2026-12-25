const formGasto = document.getElementById("formGasto");

// Guarda los gastos, siempre ordenados: primero el que vence antes
function guardarGastos() {
  gastos.sort(function (a, b) {
    return a.vence.localeCompare(b.vence);
  });
  localStorage.setItem("gastos", JSON.stringify(gastos));
}

// Cuántos días faltan para una fecha (negativo si ya pasó)
function diasPara(fecha) {
  const vence = new Date(fecha + "T00:00:00");
  const hoy = new Date(diaDeHoy() + "T00:00:00");
  return Math.round((vence - hoy) / (1000 * 60 * 60 * 24));
}

// Convierte los días en palabras
function textoVence(dias) {
  if (dias === 0) {
    return "Vence hoy";
  }
  const cantidad = Math.abs(dias) + (Math.abs(dias) === 1 ? " día" : " días");
  return dias < 0 ? "Vencido hace " + cantidad : "Vence en " + cantidad;
}

// Dibuja la lista de gastos programados
function mostrarGastos() {
  const tabla = document.getElementById("tablaGastos");
  tabla.innerHTML = "";

  gastos.forEach(function (gasto, i) {
    const dias = diasPara(gasto.vence);
    const fila = document.createElement("tr");
    fila.classList.toggle("vencido", dias < 0);
    fila.innerHTML = `
      <td>${gasto.nombre}</td>
      <td>${textoMonto(gasto.monto, gasto.moneda)}</td>
      <td>${gasto.frecuencia}</td>
      <td>${new Date(gasto.vence + "T00:00:00").toLocaleDateString()}</td>
      <td>${textoVence(dias)}</td>
      <td><button class="btn-eliminar" onclick="eliminarGasto(${i})">Eliminar</button></td>
    `;
    tabla.appendChild(fila);
  });
}

// Elimina un gasto programado
function eliminarGasto(i) {
  if (!confirm("¿Eliminar " + gastos[i].nombre + "?")) {
    return;
  }
  gastos.splice(i, 1);
  guardarGastos();
  mostrarGastos();
}

// Agregar un gasto programado
formGasto.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const vence = document.getElementById("gastoVence").value;

  gastos.push({
    nombre: document.getElementById("gastoNombre").value,
    monto: Number(document.getElementById("gastoMonto").value),
    moneda: document.getElementById("gastoMoneda").value,
    frecuencia: document.getElementById("gastoFrecuencia").value,
    vence: vence,
    dia: Number(vence.slice(8)),
    pagos: []
  });

  guardarGastos();
  mostrarGastos();
  formGasto.reset();
});