const gananciaMes = document.getElementById("gananciaMes");

// El mes de una fecha: "2026-12"
function mesDe(fecha) {
  // Los bancos guardan solo el día: "2026-12-29"
  if (fecha.length === 10) {
    return fecha.slice(0, 7);
  }
  return new Date(fecha).toLocaleDateString("sv").slice(0, 7);
}

// Deja solo lo que pasó en un mes
function delMes(lista, mes) {
  return lista.filter(function (item) {
    return mesDe(item.fecha) === mes;
  });
}

// Pasa un monto a dólares, con la tasa de ese día o la de hoy
function aDolares(monto, moneda, tasaDelDia) {
  if (moneda === "usd") {
    return monto;
  }
  const cambio = tasaDelDia || tasa;
  return cambio > 0 ? monto / cambio : 0;
}

// Suma una lista: "cuanto" dice qué monto sacar de cada cosa
function sumarCon(lista, cuanto) {
  let suma = 0;
  lista.forEach(function (item) {
    suma += cuanto(item);
  });
  return suma;
}

// Gastos anotados a mano en la caja
// Los demás (compras, abonos, nómina, programados) se cuentan en su módulo
function gastosDeCaja(mes) {
  let lista = [];
  cajas.forEach(function (caja) {
    lista = lista.concat(caja.movimientos.filter(function (mov) {
      return mov.tipo === "Gasto" && !mov.compra && !mov.abono && !mov.nomina && !mov.programado
        && !mov.mantenimiento;
    }));
  });
  return sumarCon(delMes(lista, mes), function (mov) {
    return aDolares(mov.monto, mov.moneda, mov.tasa);
  });
}

// Pagos de luz, internet, alquiler... salgan de donde salgan
function gastosProgramados(mes) {
  let lista = [];
  gastos.forEach(function (gasto) {
    lista = lista.concat(gasto.pagos);
  });
  return sumarCon(delMes(lista, mes), function (pago) {
    return aDolares(pago.monto, pago.moneda, pago.tasa);
  });
}

// Mantenimiento de vehículos y herramientas
function mantenimientosDe(mes) {
  let lista = [];
  equipos.forEach(function (equipo) {
    lista = lista.concat(equipo.mantenimientos);
  });
  return sumarCon(delMes(lista, mes), function (mantenimiento) { return mantenimiento.costo; });
}

// Comisiones que cobró el banco
function comisionesBanco(mes) {
  let suma = 0;
  bancos.forEach(function (banco) {
    delMes(banco.movimientos, mes).forEach(function (mov) {
      if (mov.tipo === "Comisión") {
        suma += aDolares(mov.monto, banco.moneda);
      }
    });
  });
  return suma;
}

// Calcula todo lo del mes, en dólares
function calcularMes(mes) {
  const ventasMes = delMes(ventas, mes);
  const danos = delMes(salidas, mes).filter(function (salida) {
    return salida.motivo === "Daño";
  });

  const cuenta = {
    ventas: sumarCon(ventasMes, function (venta) { return venta.total; }),
    servicios: sumarCon(delMes(servicios, mes), function (servicio) { return servicio.total; }),
    costo: sumarCon(ventasMes, function (venta) { return (venta.costo || 0) * venta.cantidad; }),
    gastos: gastosDeCaja(mes),
    programados: gastosProgramados(mes),
    mantenimiento: mantenimientosDe(mes),
    nomina: sumarCon(delMes(nominas, mes), function (pago) { return pago.monto; }),
    banco: comisionesBanco(mes),
    garantias: sumarCon(delMes(reclamos, mes), function (reclamo) { return reclamo.costo; }),
    danos: sumarCon(danos, function (salida) { return (salida.costo || 0) * salida.cantidad; }),
    // Al revés que en el conteo: positivo = faltó mercancía
    conteo: -sumarCon(delMes(conteos, mes), function (conteo) { return valorConteo(conteo.lineas); }),
    sinCosto: ventasMes.filter(function (venta) { return !venta.costo; }).length
  };

  cuenta.entro = cuenta.ventas + cuenta.servicios;
  cuenta.salio = cuenta.costo + cuenta.gastos + cuenta.programados + cuenta.nomina
    + cuenta.banco + cuenta.garantias + cuenta.danos + cuenta.conteo
    + cuenta.mantenimiento;
  cuenta.ganancia = Number((cuenta.entro - cuenta.salio).toFixed(2));
  return cuenta;
}

// Dibuja la ganancia del mes elegido
function mostrarGanancia() {
  const cuenta = calcularMes(gananciaMes.value || diaDeHoy().slice(0, 7));

  function fila(nombre, monto, signo) {
    return `<tr><td>${nombre}</td><td>${signo} ${textoMonto(monto, "usd")}</td></tr>`;
  }

  document.getElementById("tablaGanancia").innerHTML =
    fila("Repuestos vendidos", cuenta.ventas, "+")
    + fila("Servicios (mano de obra)", cuenta.servicios, "+")
    + `<tr><th>Total vendido</th><th>${textoMonto(cuenta.entro, "usd")}</th></tr>`
    + fila("Costo de los repuestos", cuenta.costo, "-")
    + fila("Gastos de caja", cuenta.gastos, "-")
    + fila("Gastos programados", cuenta.programados, "-")
    + fila("Mantenimiento de equipos", cuenta.mantenimiento, "-")
    + fila("Nómina pagada", cuenta.nomina, "-")
    + fila("Comisiones del banco", cuenta.banco, "-")
    + fila("Garantías", cuenta.garantias, "-")
    + fila("Daños", cuenta.danos, "-")
    + fila("Diferencias del conteo", Math.abs(cuenta.conteo), cuenta.conteo < 0 ? "+" : "-")
    + `<tr><th>Total de costos y gastos</th><th>${textoMonto(cuenta.salio, "usd")}</th></tr>`;

  const perdio = cuenta.ganancia < 0;
  document.getElementById("resultadoMes").textContent =
    (perdio ? "Pérdida del mes: " : "Ganancia del mes: ") + textoMonto(Math.abs(cuenta.ganancia), "usd");

  document.getElementById("avisoGanancia").textContent = cuenta.sinCosto > 0
    ? "Ventas sin costo anotado: " + cuenta.sinCosto + ". La ganancia real es menor."
    : "";
    
  graficoCostos(cuenta);
}

gananciaMes.value = diaDeHoy().slice(0, 7);
gananciaMes.addEventListener("change", mostrarGanancia);

// Al entrar a la sección, calculamos de nuevo
document.querySelector('nav button[data-ir="ganancia"]').addEventListener("click", mostrarGanancia);

mostrarGanancia();
