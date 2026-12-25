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
            <td>
        <button class="btn-mini" onclick="pagarGasto(${i})">Pagar</button>
        ${gasto.pagos.length > 0 ? `<button class="btn-mini" onclick="deshacerPago(${i})">Deshacer pago</button>` : ""}
        <button class="btn-eliminar" onclick="eliminarGasto(${i})">Eliminar</button>
      </td>
    `;
    tabla.appendChild(fila);
  });
   mostrarAvisos();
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
// Calcula el próximo vencimiento según la frecuencia
function proximaFecha(gasto) {
  const fecha = new Date(gasto.vence + "T00:00:00");

  if (gasto.frecuencia === "Semanal") {
    fecha.setDate(fecha.getDate() + 7);
  } else if (gasto.frecuencia === "Quincenal") {
    fecha.setDate(fecha.getDate() + 15);
  } else {
    // Mensual o anual: mismo día, o el último si el mes es más corto
    const meses = gasto.frecuencia === "Mensual" ? 1 : 12;
    const mes = fecha.getMonth() + meses;
    const ultimoDia = new Date(fecha.getFullYear(), mes + 1, 0).getDate();
    fecha.setMonth(mes, Math.min(gasto.dia, ultimoDia));
  }
  return fecha.toLocaleDateString("sv");
}

// Paga un gasto y pasa la fecha al próximo vencimiento
function pagarGasto(i) {
  const gasto = gastos[i];
  const origen = document.getElementById("gastoOrigen").value;
  const monto = textoMonto(gasto.monto, gasto.moneda);

  if (!confirm("¿Pagar " + gasto.nombre + " (" + monto + ")? Sale de: " + origen)) {
    return;
  }

  let fecha = new Date().toISOString();
  if (origen === "Caja") {
    const anotado = anotarSalidaCaja("Gasto", gasto.moneda, gasto.monto, gasto.nombre, true);
    if (!anotado) {
      return;
    }
    fecha = anotado.fecha;
  }

  gasto.pagos.push({
    fecha: fecha,
    monto: gasto.monto,
    moneda: gasto.moneda,
    tasa: tasa,
    origen: origen,
    vencia: gasto.vence
  });
  gasto.vence = proximaFecha(gasto);

  guardarGastos();
  mostrarGastos();
}

// Deshace el último pago y devuelve la fecha anterior
function deshacerPago(i) {
  const gasto = gastos[i];
  const pago = gasto.pagos[gasto.pagos.length - 1];

  if (!confirm("¿Deshacer el último pago de " + gasto.nombre + "?")) {
    return;
  }

  // Si salió de la caja, también lo quitamos de la caja
  if (pago.origen === "Caja") {
    if (cajaCerrada()) {
      return;
    }
    const caja = cajaDeHoy();
    const posicion = caja ? caja.movimientos.findIndex(function (mov) {
      return mov.programado && mov.fecha === pago.fecha;
    }) : -1;

    if (posicion === -1) {
      alert("Ese pago salió de la caja de otro día y ya no se puede deshacer.");
      return;
    }
    caja.movimientos.splice(posicion, 1);
    localStorage.setItem("cajas", JSON.stringify(cajas));
    mostrarEfectivo();
  }

  gasto.pagos.pop();
  gasto.vence = pago.vencia;
  guardarGastos();
  mostrarGastos();
}

// Muestra en Inicio lo vencido y lo que vence pronto
function mostrarAvisos() {
  const lista = document.getElementById("listaAvisos");
  lista.innerHTML = "";

  const avisos = gastos.filter(function (gasto) {
    return diasPara(gasto.vence) <= DIAS_AVISO;
  });

  avisos.forEach(function (gasto) {
    const dias = diasPara(gasto.vence);
    const aviso = document.createElement("li");
    aviso.classList.toggle("vencido", dias < 0);
    aviso.textContent = gasto.nombre + ": " + textoMonto(gasto.monto, gasto.moneda) + " - " + textoVence(dias);
    lista.appendChild(aviso);
  });

  document.getElementById("sinAvisos").hidden = avisos.length > 0;
}