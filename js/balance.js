// El efectivo que hay en una moneda, aunque hoy no se haya abierto la caja
function efectivoEn(moneda) {
  const campo = moneda === "usd" ? "contadoUsd" : "contadoBs";
  const esperado = moneda === "usd" ? "esperadoUsd" : "esperadoBs";
  const caja = cajaDeHoy();

  if (caja && caja.cierre) {
    // Lo que se contó, más lo que entró después de cerrar
    return caja.cierre[campo] + debeHaber(moneda) - caja.cierre[esperado];
  }
  if (caja) {
    return debeHaber(moneda);
  }

  // Sin caja hoy: lo contado en el último cierre, más lo que entró hoy
  const cerradas = cajas.filter(function (c) {
    return c.cierre;
  });
  const ultima = cerradas[cerradas.length - 1];
  return (ultima ? ultima.cierre[campo] : 0) + debeHaber(moneda);
}

// Calcula lo que tiene y lo que debe el negocio, en dólares
function calcularBalance() {
  const semana = lunesDe(diaDeHoy());
  const saldos = clientes.map(saldoDe);

  const tiene = {
    caja: efectivoEn("usd") + aDolares(efectivoEn("bs"), "bs"),
    bancos: sumarCon(bancos, function (banco) {
      return aDolares(saldoBanco(banco), banco.moneda);
    }),
    inventario: sumarCon(inventario, function (repuesto) {
      return repuesto.cantidad * (repuesto.costo || 0);
    }),
    prestados: sumarCon(salidas, function (salida) {
      return pendienteDe(salida) * (salida.costo || 0);
    }),
    equipos: sumarCon(equipos, function (equipo) {
      return equipo.estado === "Activo" ? equipo.valor : 0;
    }),
    // Saldo positivo: el cliente nos debe
    clientes: sumarCon(saldos, function (saldo) { return Math.max(saldo, 0); })
  };

  const debe = {
    proveedores: sumarCon(deudasProveedores(), function (deuda) { return deuda.total; }),
    nomina: sumarCon(empleados.map(function (empleado, i) {
      return Math.max(cuentaNomina(i, semana).falta, 0);
    }), function (falta) { return falta; }),
    gastos: sumarCon(gastos, function (gasto) {
      const vencido = !gasto.eliminado && diasPara(gasto.vence) < 0;
      return vencido ? aDolares(gasto.monto, gasto.moneda) : 0;
    }),
    // Saldo negativo: el cliente pagó por adelantado
    adelantos: sumarCon(saldos, function (saldo) { return Math.max(-saldo, 0); })
  };

  const totalTiene = tiene.caja + tiene.bancos + tiene.inventario + tiene.prestados
    + tiene.equipos + tiene.clientes;
  const totalDebe = debe.proveedores + debe.nomina + debe.gastos + debe.adelantos;

  return {
    tiene: tiene,
    debe: debe,
    totalTiene: totalTiene,
    totalDebe: totalDebe,
    patrimonio: Number((totalTiene - totalDebe).toFixed(2))
  };
}

// Escribe un monto que puede ser negativo: "-$5.00"
function montoConSigno(monto) {
  return (monto < 0 ? "-" : "") + textoMonto(Math.abs(monto), "usd");
}

function filaBalance(nombre, monto) {
  return `<tr><td>${nombre}</td><td>${montoConSigno(monto)}</td></tr>`;
}

function totalBalance(nombre, monto) {
  return `<tr><th>${nombre}</th><th>${montoConSigno(monto)}</th></tr>`;
}

// Dibuja el balance de hoy
function mostrarBalance() {
  const balance = calcularBalance();

  document.getElementById("tablaTiene").innerHTML =
    filaBalance("Efectivo en caja", balance.tiene.caja)
    + filaBalance("Bancos", balance.tiene.bancos)
    + filaBalance("Inventario al costo", balance.tiene.inventario)
    + filaBalance("Repuestos prestados", balance.tiene.prestados)
    + filaBalance("Vehículos y herramientas", balance.tiene.equipos)
    + filaBalance("Deudas de clientes", balance.tiene.clientes)
    + totalBalance("Total que tiene", balance.totalTiene);

  document.getElementById("tablaDebe").innerHTML =
    filaBalance("Proveedores", balance.debe.proveedores)
    + filaBalance("Nómina de esta semana", balance.debe.nomina)
    + filaBalance("Gastos vencidos", balance.debe.gastos)
    + filaBalance("Adelantos de clientes", balance.debe.adelantos)
    + totalBalance("Total que debe", balance.totalDebe);

  document.getElementById("patrimonio").textContent =
    "Patrimonio (lo que es del dueño): " + montoConSigno(balance.patrimonio);

  mostrarAvisosBalance();
}

// Dice qué puede hacer que el balance no sea exacto
function mostrarAvisosBalance() {
  const avisos = [];
  const sinCosto = inventario.filter(function (repuesto) {
    return repuesto.cantidad > 0 && !repuesto.costo;
  }).length;
  const ultima = cajas[cajas.length - 1];

  if (sinCosto > 0) {
    avisos.push("Repuestos sin costo anotado: " + sinCosto + ". El inventario vale más.");
  }
  if (tasa === 0) {
    avisos.push("Escribe la tasa de cambio: sin ella no se cuentan los bolívares.");
  }
  if (ultima && ultima.dia !== diaDeHoy() && !ultima.cierre) {
    avisos.push("La última caja no se cerró. El efectivo puede no ser exacto.");
  }

  document.getElementById("avisosBalance").textContent = avisos.join(" ");
}

document.querySelector('nav button[data-ir="balance"]').addEventListener("click", mostrarBalance);
mostrarBalance();
