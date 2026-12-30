const inputNominaDia = document.getElementById("nominaDia");
const tablaNomina = document.getElementById("tablaNomina");
const tablaPagosNomina = document.getElementById("tablaPagosNomina");

// El lunes de la semana de un día: "2026-12-29" da "2026-12-28"
function lunesDe(dia) {
  const fecha = new Date(dia + "T00:00:00");
  // getDay: domingo = 0, lunes = 1... Así contamos los días desde el lunes
  const desdeLunes = (fecha.getDay() + 6) % 7;
  fecha.setDate(fecha.getDate() - desdeLunes);
  return fecha.toLocaleDateString("sv");
}

// Suma las comisiones de un empleado en una semana
function comisionesDe(i, semana) {
  let suma = 0;
  servicios.forEach(function (servicio) {
    const dia = new Date(servicio.fecha).toLocaleDateString("sv");
    if (lunesDe(dia) !== semana) {
      return;
    }
    (servicio.tecnicos || []).forEach(function (tecnico) {
      if (tecnico.empleado === i) {
        suma += tecnico.monto;
      }
    });
  });
  return suma;
}

// Faltas y descuento de un empleado en una semana
function faltasDe(i, semana, sueldo) {
  const faltas = asistencias.filter(function (asistencia) {
    return asistencia.empleado === i && asistencia.estado === "Faltó"
      && lunesDe(asistencia.dia) === semana;
  });

  let descuento = 0;
  faltas.forEach(function (falta) {
    descuento += sueldo / falta.dias;
  });

  // Nunca se descuenta más que el sueldo
  return {
    cantidad: faltas.length,
    descuento: Number(Math.min(descuento, sueldo).toFixed(2))
  };
}

// Calcula lo que ganó, lo que ya se le pagó y lo que falta
function cuentaNomina(i, semana) {
  const empleado = empleados[i];
  const pagos = nominas.filter(function (pago) {
    return pago.empleado === i && pago.semana === semana;
  });

  let sueldo = empleado.activo ? empleado.sueldo : 0;
  // Si ya cobró esa semana, usamos el sueldo que tenía ese día
  if (pagos.length > 0) {
    sueldo = pagos[0].sueldo;
  }

  let pagado = 0;
  pagos.forEach(function (pago) {
    pagado += pago.monto;
  });

  const comisiones = comisionesDe(i, semana);
  const faltas = faltasDe(i, semana, sueldo);
  return {
    sueldo: sueldo,
    faltas: faltas.cantidad,
    descuento: faltas.descuento,
    comisiones: comisiones,
    pagado: pagado,
    falta: Number((sueldo - faltas.descuento + comisiones - pagado).toFixed(2))
  };
}

// Dibuja la nómina de la semana elegida
function mostrarNomina() {
  const semana = semanaElegida();
  const domingo = new Date(semana + "T00:00:00");
  domingo.setDate(domingo.getDate() + 6);
  document.getElementById("textoSemana").textContent =
    "Del lunes " + new Date(semana + "T00:00:00").toLocaleDateString()
    + " al domingo " + domingo.toLocaleDateString();

  tablaNomina.innerHTML = "";
  let total = 0;

  empleados.forEach(function (empleado, i) {
    const cuenta = cuentaNomina(i, semana);

    // Los inactivos solo aparecen si ganaron o cobraron algo esa semana
    if (!empleado.activo && cuenta.comisiones + cuenta.pagado === 0) {
      return;
    }

    // Si el adelanto fue mayor que lo ganado, falta es negativo y no suma
    total += Math.max(cuenta.falta, 0);

    let estado = "Al día";
    if (cuenta.falta > 0) {
      estado = `<button class="btn-mini" onclick="pagarNomina(${i})">Pagar</button>`;
    } else if (cuenta.falta < 0) {
      estado = "Adelantado de más: " + textoMonto(-cuenta.falta, "usd");
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${empleado.nombre}</td>
      <td>
        ${textoMonto(cuenta.sueldo, "usd")}
        <span class="precio-bs">${cuenta.descuento > 0 ? "- " + textoMonto(cuenta.descuento, "usd") + " por faltas: " + cuenta.faltas : ""}</span>
      </td>
      <td>${textoMonto(cuenta.comisiones, "usd")}</td>
      <td>${textoMonto(cuenta.pagado, "usd")}</td>
      <td>${textoMonto(Math.max(cuenta.falta, 0), "usd")}</td>
      <td>
        ${estado}
        <button class="btn-mini" onclick="adelantarNomina(${i})">Adelanto</button>
      </td>
    `;
    tablaNomina.appendChild(fila);
  });

  document.getElementById("totalNomina").textContent =
    "Total por pagar: " + textoMonto(total, "usd");
  mostrarPagosNomina(semana);
}

// Dibuja los pagos hechos de esa semana
function mostrarPagosNomina(semana) {
  tablaPagosNomina.innerHTML = "";
  nominas.forEach(function (pago, i) {
    if (pago.semana !== semana) {
      return;
    }
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(pago.fecha).toLocaleDateString()}</td>
      <td>${pago.nombre}</td>
      <td>${pago.tipo || "Pago"}</td>
      <td>${textoMonto(pago.monto, "usd")}</td>
      <td>${pago.origen}</td>
      <td><button class="btn-eliminar" onclick="deshacerNomina(${i})">Deshacer</button></td>
    `;
    tablaPagosNomina.appendChild(fila);
  });
}

// La semana que se está viendo
function semanaElegida() {
  return lunesDe(inputNominaDia.value || diaDeHoy());
}

// Paga lo que falta de la semana a un empleado
function pagarNomina(i) {
  registrarNomina(i, cuentaNomina(i, semanaElegida()).falta, "Pago");
}

// Da una parte antes de tiempo: después se resta sola de lo que falta
function adelantarNomina(i) {
  const respuesta = prompt("¿Cuánto se le adelanta a " + empleados[i].nombre + "? ($)");
  if (respuesta === null) {
    return;
  }

  // Aceptamos 10,50 y 10.50
  const monto = Number(Number(respuesta.replace(",", ".")).toFixed(2));
  if (!(monto > 0)) {
    alert("Escribe un monto mayor que 0");
    return;
  }

  const falta = Math.max(cuentaNomina(i, semanaElegida()).falta, 0);
  if (monto > falta &&
      !confirm("Hasta ahora solo le faltan por cobrar " + textoMonto(falta, "usd") + ". ¿Adelantar más?")) {
    return;
  }

  registrarNomina(i, monto, "Adelanto");
}

// Saca el dinero y guarda el pago (sirve para pagos y adelantos)
function registrarNomina(i, monto, tipo) {
  const semana = semanaElegida();
  const nombre = empleados[i].nombre;
  const origen = document.getElementById("nominaOrigen").value;

  if (!confirm(tipo + " de " + textoMonto(monto, "usd") + " a " + nombre + ". Sale de: " + origen + ". ¿Continuar?")) {
    return;
  }

  // El sueldo se lee antes de guardar el pago
  const sueldo = cuentaNomina(i, semana).sueldo;

  // Primero el dinero, con la misma función de las compras
  const fecha = pagarCompra(origen, monto, (tipo === "Pago" ? "Nómina: " : "Adelanto: ") + nombre, "nomina");
  if (!fecha) {
    return;
  }

  nominas.push({
    fecha: fecha,
    semana: semana,
    empleado: i,
    nombre: nombre,
    tipo: tipo,
    sueldo: sueldo,
    monto: monto,
    origen: origen,
    tasa: tasa
  });
  localStorage.setItem("nominas", JSON.stringify(nominas));
  mostrarNomina();
}

// Deshace un pago y devuelve el dinero a la caja o al banco
function deshacerNomina(i) {
  const pago = nominas[i];

  if (!confirm("¿Deshacer el " + (pago.tipo || "Pago").toLowerCase() + " de " + textoMonto(pago.monto, "usd") + " a " + pago.nombre + "?")) {
    return;
  }
  if (!devolverPago(pago.origen, pago.fecha, "nomina")) {
    return;
  }

  nominas.splice(i, 1);
  localStorage.setItem("nominas", JSON.stringify(nominas));
  mostrarNomina();
}

// Al cambiar el día, mostramos esa semana
inputNominaDia.addEventListener("change", mostrarNomina);
inputNominaDia.value = diaDeHoy();