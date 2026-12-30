const formFondo = document.getElementById("formFondo");
const formSalidaCaja = document.getElementById("formSalidaCaja");
const formCierre = document.getElementById("formCierre");

// La fecha de hoy como texto: "2026-12-25"
function diaDeHoy() {
  return new Date().toLocaleDateString("sv");
}

// Busca la caja de hoy (si no se ha abierto, no encuentra nada)
function cajaDeHoy() {
  return cajas.find(function (caja) {
    return caja.dia === diaDeHoy();
  });
}

// Cuánto entró hoy por una forma de pago
function entroHoy(metodo) {
  return sumarHoy(listaCaja().filter(function (item) {
    return item.metodo === metodo;
  }));
}

// Suma lo que salió hoy: tipo "Gasto" o "Retiro", moneda "usd" o "bs"
function salioHoy(tipo, moneda) {
  const caja = cajaDeHoy();
  let total = 0;
  if (caja) {
    caja.movimientos.forEach(function (mov) {
      if (mov.tipo === tipo && mov.moneda === moneda) {
        total += mov.monto;
      }
    });
  }
  return total;
}

// El efectivo que debe haber en una moneda: fondo + entró - gastos - retiros
function debeHaber(moneda) {
  const caja = cajaDeHoy();
  let fondo = 0;
  if (caja) {
    fondo = moneda === "usd" ? caja.fondoUsd : caja.fondoBs;
  }
  const entro = moneda === "usd" ? entroHoy("Efectivo $").usd : entroHoy("Efectivo Bs").bs;
  const total = fondo + entro - salioHoy("Gasto", moneda) - salioHoy("Retiro", moneda);
  return Number(total.toFixed(2));
}

// Escribe un monto con su moneda
function textoMonto(monto, moneda) {
  return (moneda === "usd" ? "$" : "Bs ") + monto.toFixed(2);
}

// Dibuja el efectivo que debe haber en la caja
function mostrarEfectivo() {
  const caja = cajaDeHoy();

  document.getElementById("estadoCaja").textContent =
    caja ? "Caja abierta" : "Todavía no has abierto la caja de hoy";

  document.getElementById("tablaEfectivo").innerHTML = `
    <tr><td>Fondo inicial</td><td>${textoMonto(caja ? caja.fondoUsd : 0, "usd")}</td><td>${textoMonto(caja ? caja.fondoBs : 0, "bs")}</td></tr>
    <tr><td>Entró hoy</td><td>${textoMonto(entroHoy("Efectivo $").usd, "usd")}</td><td>${textoMonto(entroHoy("Efectivo Bs").bs, "bs")}</td></tr>
    <tr><td>Gastos</td><td>${textoMonto(salioHoy("Gasto", "usd"), "usd")}</td><td>${textoMonto(salioHoy("Gasto", "bs"), "bs")}</td></tr>
    <tr><td>Retiros del dueño</td><td>${textoMonto(salioHoy("Retiro", "usd"), "usd")}</td><td>${textoMonto(salioHoy("Retiro", "bs"), "bs")}</td></tr>
    <tr><th>Debe haber</th><th>${textoMonto(debeHaber("usd"), "usd")}</th><th>${textoMonto(debeHaber("bs"), "bs")}</th></tr>
  `;

  mostrarSalidasCaja();
  mostrarCierre();
}

// Guardar el fondo: abre la caja de hoy o corrige el fondo
formFondo.addEventListener("submit", function (evento) {
  evento.preventDefault();
    if (cajaCerrada()) {
    return;
  }

  let caja = cajaDeHoy();
  if (!caja) {
    caja = { dia: diaDeHoy(), movimientos: [] };
    cajas.push(caja);
  }
  caja.fondoUsd = Number(document.getElementById("fondoUsd").value);
  caja.fondoBs = Number(document.getElementById("fondoBs").value);

  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
  formFondo.reset();
});
// Dibuja la lista de gastos y retiros de hoy
function mostrarSalidasCaja() {
  const tabla = document.getElementById("tablaSalidasCaja");
  const caja = cajaDeHoy();
  tabla.innerHTML = "";
  if (!caja) {
    return;
  }

  caja.movimientos.forEach(function (mov, i) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(mov.fecha).toLocaleTimeString()}</td>
      <td>${mov.tipo}</td>
      <td>${mov.detalle || "-"}</td>
      <td>${textoMonto(mov.monto, mov.moneda)}</td>
      <td><button class="btn-eliminar" onclick="eliminarSalidaCaja(${i})">Eliminar</button></td>
    `;
    tabla.appendChild(fila);
  });
}

// Borra un gasto o retiro anotado por error
function eliminarSalidaCaja(i) {
       if (cajaCerrada()) {
    return;
  }
    if (cajaDeHoy().movimientos[i].programado) {
    alert("Es un gasto programado. Deshaz el pago desde Gastos.");
    return;
  }
  if (cajaDeHoy().movimientos[i].abono) {
  alert("Es un abono a un proveedor. Deshazlo desde Proveedores.");
  return;
}
if (cajaDeHoy().movimientos[i].compra) {
  alert("Es el pago de una compra. Anúlala desde Compras.");
  return;
}
  if (cajaDeHoy().movimientos[i].nomina) {
    alert("Es un pago de nómina. Deshazlo desde Empleados.");
    return;
  }
    if (cajaDeHoy().movimientos[i].mantenimiento) {
    alert("Es un mantenimiento. Deshazlo desde Equipos.");
    return;
  }
  if (!confirm("¿Eliminar este movimiento?")) {
    return;
  }
  cajaDeHoy().movimientos.splice(i, 1);
  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
}

// Anota una salida de dinero. Devuelve lo anotado, o null si no se pudo
function anotarSalidaCaja(tipo, moneda, monto, detalle, programado) {
  if (cajaCerrada()) {
    return null;
  }
  const caja = cajaDeHoy();
  if (!caja) {
    alert("Primero guarda el fondo inicial de hoy en Caja");
    return null;
  }

  // No puede salir más dinero del que hay
  if (monto > debeHaber(moneda)) {
    alert("No hay suficiente efectivo. Hay " + textoMonto(debeHaber(moneda), moneda));
    return null;
  }

  const movimiento = {
    fecha: new Date().toISOString(),
    tipo: tipo,
    moneda: moneda,
    monto: monto,
    detalle: detalle,
    programado: programado,
    tasa: tasa
  };
  caja.movimientos.push(movimiento);
  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
  return movimiento;
}

// Registrar un gasto o un retiro
formSalidaCaja.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const anotado = anotarSalidaCaja(
    document.getElementById("salidaCajaTipo").value,
    document.getElementById("salidaCajaMoneda").value,
    Number(document.getElementById("salidaCajaMonto").value),
    document.getElementById("salidaCajaDetalle").value,
    false
  );

  // Si no se pudo anotar, dejamos el formulario como está
  if (anotado) {
    formSalidaCaja.reset();
  }
});

// Avisa si la caja de hoy ya se cerró
function cajaCerrada() {
  const caja = cajaDeHoy();
  if (caja && caja.cierre) {
    alert("La caja de hoy ya está cerrada. Reábrela para hacer cambios.");
    return true;
  }
  return false;
}

// Dice si falta dinero, sobra o está exacto
function textoDiferencia(contado, esperado, moneda) {
  const diferencia = Number((contado - esperado).toFixed(2));
  if (diferencia < 0) {
    return "Faltan " + textoMonto(-diferencia, moneda);
  }
  if (diferencia > 0) {
    return "Sobran " + textoMonto(diferencia, moneda);
  }
  return "Exacto";
}

// Muestra el formulario de cierre o el resultado
function mostrarCierre() {
  const caja = cajaDeHoy();
  const cierre = caja ? caja.cierre : null;

  formCierre.hidden = Boolean(cierre);
  document.getElementById("resultadoCierre").hidden = !cierre;
  if (!cierre) {
    return;
  }

  document.getElementById("estadoCaja").textContent = "Caja cerrada";
  document.getElementById("tablaCierre").innerHTML = `
    <tr><td>Debía haber</td><td>${textoMonto(cierre.esperadoUsd, "usd")}</td><td>${textoMonto(cierre.esperadoBs, "bs")}</td></tr>
    <tr><td>Contado</td><td>${textoMonto(cierre.contadoUsd, "usd")}</td><td>${textoMonto(cierre.contadoBs, "bs")}</td></tr>
    <tr><th>Diferencia</th><th>${textoDiferencia(cierre.contadoUsd, cierre.esperadoUsd, "usd")}</th><th>${textoDiferencia(cierre.contadoBs, cierre.esperadoBs, "bs")}</th></tr>
  `;

  // Si se cobró en efectivo después de cerrar, el cierre quedó viejo
  const cambio = debeHaber("usd") !== cierre.esperadoUsd || debeHaber("bs") !== cierre.esperadoBs;
  document.getElementById("avisoCierre").textContent =
    cambio ? "Entró efectivo después del cierre. Reabre la caja y cuenta otra vez." : "";
}

// Cerrar la caja: guarda lo esperado y lo contado
formCierre.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const caja = cajaDeHoy();
  if (!caja) {
    alert("Primero guarda el fondo inicial de hoy");
    return;
  }

  caja.cierre = {
    fecha: new Date().toISOString(),
    esperadoUsd: debeHaber("usd"),
    esperadoBs: debeHaber("bs"),
    contadoUsd: Number(document.getElementById("contadoUsd").value),
    contadoBs: Number(document.getElementById("contadoBs").value)
  };

  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
  formCierre.reset();
});

// Reabrir la caja: borra el cierre de hoy
document.getElementById("reabrirCaja").addEventListener("click", function () {
  if (!confirm("¿Reabrir la caja? Tendrás que contar otra vez.")) {
    return;
  }
  delete cajaDeHoy().cierre;
  localStorage.setItem("cajas", JSON.stringify(cajas));
  mostrarEfectivo();
});

// Al abrir la página, propone como fondo lo contado en el último cierre
function proponerFondo() {
  const ultima = cajas[cajas.length - 1];
  if (cajaDeHoy() || !ultima || !ultima.cierre) {
    return;
  }
  document.getElementById("fondoUsd").value = ultima.cierre.contadoUsd;
  document.getElementById("fondoBs").value = ultima.cierre.contadoBs;
}
proponerFondo();