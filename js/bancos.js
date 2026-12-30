const formBanco = document.getElementById("formBanco");
const formMovBanco = document.getElementById("formMovBanco");
const selectBanco = document.getElementById("movBancoCuenta");
const inputFechaBanco = document.getElementById("movBancoFecha");
const tablaBancos = document.getElementById("tablaBancos");
const tablaMovBanco = document.getElementById("tablaMovBanco");

function guardarBancos() {
  localStorage.setItem("bancos", JSON.stringify(bancos));
}

// Saldo de una cuenta: saldo inicial + depósitos - retiros - comisiones
function saldoBanco(banco) {
  let saldo = banco.saldoInicial;
  banco.movimientos.forEach(function (mov) {
    if (mov.tipo === "Depósito") {
      saldo += mov.monto;
    } else {
      saldo -= mov.monto;
    }
  });
  return Number(saldo.toFixed(2));
}

// Dibuja las cuentas y llena el select
function mostrarBancos() {
  const elegido = selectBanco.value;
  tablaBancos.innerHTML = "";
  selectBanco.innerHTML = "";
  let totalUsd = 0;
  let totalBs = 0;

  bancos.forEach(function (banco, i) {
    const saldo = saldoBanco(banco);
    if (banco.moneda === "usd") {
      totalUsd += saldo;
    } else {
      totalBs += saldo;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${banco.nombre}</td>
      <td>${banco.moneda === "usd" ? "Dólares" : "Bolívares"}</td>
      <td>${textoMonto(saldo, banco.moneda)}</td>
    `;
    tablaBancos.appendChild(fila);

    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = banco.nombre;
    selectBanco.appendChild(opcion);
  });

  // Dejamos elegida la misma cuenta de antes
  if (elegido !== "") {
    selectBanco.value = elegido;
  }

  document.getElementById("totalBancos").textContent =
    "Total en bancos: " + textoMonto(totalUsd, "usd") + " y " + textoMonto(totalBs, "bs");

  mostrarMovBanco();
  mostrarMetodos();
  llenarOrigenes();
}

// Dibuja los movimientos de la cuenta elegida
function mostrarMovBanco() {
  tablaMovBanco.innerHTML = "";
  const banco = bancos[selectBanco.value];
  document.getElementById("tituloMovBanco").textContent =
    banco ? "Movimientos de " + banco.nombre : "Movimientos";
  mostrarConciliacion();
  if (!banco) {
    return;
  }

  banco.movimientos.forEach(function (mov, i) {
    const marca = mov.conciliado ? "✓"
      : `<input type="checkbox" onchange="marcarMov(${i})" ${mov.marcado ? "checked" : ""}>`;

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${marca}</td>
      <td>${new Date(mov.fecha + "T00:00:00").toLocaleDateString()}</td>
      <td>${mov.tipo}</td>
      <td>${mov.detalle || "-"}</td>
      <td>${mov.tipo === "Depósito" ? "+" : "-"} ${textoMonto(mov.monto, banco.moneda)}</td>
      <td><button class="btn-eliminar" onclick="eliminarMovBanco(${i})">Eliminar</button></td>
    `;
    tablaMovBanco.appendChild(fila);
  });
}

// Al cambiar de cuenta, mostramos sus movimientos
selectBanco.addEventListener("change", mostrarMovBanco);

// Agregar una cuenta
formBanco.addEventListener("submit", function (evento) {
  evento.preventDefault();
    // El nombre identifica a la cuenta: no se puede repetir
  if (bancoDeOrigen("Banco: " + document.getElementById("bancoNombre").value.trim())) {
    alert("Ya hay una cuenta con ese nombre");
    return;
  }
  bancos.push({
    nombre: document.getElementById("bancoNombre").value.trim(),
    moneda: document.getElementById("bancoMoneda").value,
    saldoInicial: Number(document.getElementById("bancoSaldo").value),
    movimientos: []
  });

  guardarBancos();
  mostrarBancos();
  formBanco.reset();
});

// Registrar un movimiento
formMovBanco.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const banco = bancos[selectBanco.value];
  const tipo = document.getElementById("movBancoTipo").value;
  const monto = Number(document.getElementById("movBancoMonto").value);

  if (tipo === "Retiro" && monto > saldoBanco(banco)) {
    alert("No hay suficiente saldo. Hay " + textoMonto(saldoBanco(banco), banco.moneda));
    return;
  }

  banco.movimientos.push({
    fecha: inputFechaBanco.value,
    tipo: tipo,
    monto: monto,
    detalle: document.getElementById("movBancoDetalle").value.trim()
  });

  guardarBancos();
  mostrarBancos();

  // Limpiamos solo el monto y el detalle: la cuenta y la fecha se quedan
  document.getElementById("movBancoMonto").value = "";
  document.getElementById("movBancoDetalle").value = "";
});

// Borra un movimiento anotado por error
function eliminarMovBanco(i) {
    if (bancos[selectBanco.value].movimientos[i].conciliado) {
    alert("Ya está conciliado. Primero reabre la conciliación.");
    return;
  }
    if (bancos[selectBanco.value].movimientos[i].pago) {
    alert("Es un pago. Deshazlo desde Compras, Proveedores o Gastos o Empleados según corresponda.");
    return;
  }
  if (!confirm("¿Eliminar este movimiento?")) {
    return;
  }
  bancos[selectBanco.value].movimientos.splice(i, 1);
  guardarBancos();
  mostrarBancos();
}

// La fecha empieza en hoy
inputFechaBanco.value = diaDeHoy();
// Busca la cuenta que recibe una forma de pago (puede no haber ninguna)
function cuentaDe(metodo) {
  return bancos.find(function (banco) {
    return (banco.metodos || []).includes(metodo);
  });
}

// Dibuja cada forma de pago con un select de cuentas de su misma moneda
function mostrarMetodos() {
  const tabla = document.getElementById("tablaMetodos");
  tabla.innerHTML = "";

  Object.keys(METODOS).forEach(function (grupo) {
    const moneda = grupo === "Dólares" ? "usd" : "bs";

    METODOS[grupo].forEach(function (metodo) {
      // El efectivo va a la caja, no al banco
      if (metodo.startsWith("Efectivo")) {
        return;
      }

      let opciones = '<option value="">No anotar</option>';
      bancos.forEach(function (banco, i) {
        if (banco.moneda === moneda) {
          const elegida = banco === cuentaDe(metodo) ? "selected" : "";
          opciones += `<option value="${i}" ${elegida}>${banco.nombre}</option>`;
        }
      });

      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td>${metodo}</td>
        <td><select onchange="elegirCuenta('${metodo}', this.value)">${opciones}</select></td>
      `;
      tabla.appendChild(fila);
    });
  });
}

// Guarda qué cuenta recibe una forma de pago
function elegirCuenta(metodo, i) {
  // Primero la quitamos de todas: solo puede estar en una
  bancos.forEach(function (banco) {
    banco.metodos = (banco.metodos || []).filter(function (m) {
      return m !== metodo;
    });
  });

  if (i !== "") {
    bancos[i].metodos.push(metodo);
  }
  guardarBancos();
}

// Anota un cobro en la cuenta que le toca
function anotarCobro(metodo, dolares, detalle) {
  const banco = cuentaDe(metodo);
  if (!banco) {
    return;
  }

  const monto = banco.moneda === "usd" ? dolares : dolares * tasa;
  if (monto <= 0) {
    alert("No se anotó en " + banco.nombre + ": revisa el monto y la tasa de cambio");
    return;
  }

  banco.movimientos.push({
    fecha: diaDeHoy(),
    tipo: "Depósito",
    monto: Number(monto.toFixed(2)),
    detalle: detalle + " (" + metodo + ")"
  });
  guardarBancos();
  mostrarBancos();
}
// Agrega las cuentas a los select de "¿de dónde sale el dinero?"
function llenarOrigenes() {
  document.querySelectorAll(".select-origen").forEach(function (select) {
    const elegido = select.value;

    // Quitamos las cuentas viejas para no repetirlas
    select.querySelectorAll(".opcion-banco").forEach(function (opcion) {
      opcion.remove();
    });

    bancos.forEach(function (banco) {
      const opcion = document.createElement("option");
      opcion.className = "opcion-banco";
      opcion.value = "Banco: " + banco.nombre;
      opcion.textContent = "Banco: " + banco.nombre;
      select.appendChild(opcion);
    });

    select.value = elegido;
  });
}

// Busca la cuenta de un origen como "Banco: Banesco"
function bancoDeOrigen(origen) {
  return bancos.find(function (banco) {
    return "Banco: " + banco.nombre === origen;
  });
}

// Saca un pago de una cuenta. Devuelve su fecha, o null si no se pudo
function pagarConBanco(banco, monto, moneda, detalle) {
  // Si las monedas son distintas, convertimos con la tasa
  if (banco.moneda !== moneda) {
    if (tasa === 0) {
      alert("Primero escribe la tasa de cambio");
      return null;
    }
    monto = moneda === "usd" ? monto * tasa : monto / tasa;
  }
  monto = Number(monto.toFixed(2));

  if (monto > saldoBanco(banco)) {
    alert("No hay suficiente saldo. Hay " + textoMonto(saldoBanco(banco), banco.moneda));
    return null;
  }

  // "pago" guarda la hora exacta: con ella lo encontramos al deshacer
  const pago = new Date().toISOString();
  banco.movimientos.push({
    fecha: diaDeHoy(),
    tipo: "Pago",
    monto: monto,
    detalle: detalle,
    pago: pago
  });
  guardarBancos();
  mostrarBancos();
  return pago;
}

// Quita un pago de una cuenta: el dinero vuelve. Da false si no se pudo
function devolverAlBanco(banco, pago) {
  const conciliado = banco.movimientos.some(function (mov) {
    return mov.pago === pago && mov.conciliado;
  });
  if (conciliado) {
    alert("Ese pago ya está conciliado. Primero reabre la conciliación en Bancos.");
    return false;
  }

  banco.movimientos = banco.movimientos.filter(function (mov) {
    return mov.pago !== pago;
  });
  guardarBancos();
  mostrarBancos();
  return true;
}

// ----- Conciliación -----
const formConciliacion = document.getElementById("formConciliacion");
const inputExtracto = document.getElementById("extractoSaldo");

// Marca o desmarca un movimiento que aparece en el extracto
function marcarMov(i) {
  const mov = bancos[selectBanco.value].movimientos[i];
  mov.marcado = !mov.marcado;
  guardarBancos();
  mostrarConciliacion();
}

// Saldo contando solo lo que ya apareció en un extracto
function saldoMarcado(banco) {
  return saldoBanco({
    saldoInicial: banco.saldoInicial,
    movimientos: banco.movimientos.filter(function (mov) {
      return mov.marcado || mov.conciliado;
    })
  });
}

// Lo que falta para que el extracto y lo marcado sean iguales
function diferenciaExtracto(banco) {
  return Number((Number(inputExtracto.value) - saldoMarcado(banco)).toFixed(2));
}

// Escribe cómo va la conciliación de la cuenta elegida
function mostrarConciliacion() {
  const banco = bancos[selectBanco.value];
  const texto = document.getElementById("textoConciliacion");
  const hechas = banco ? banco.conciliaciones || [] : [];
  const ultima = hechas[hechas.length - 1];

  document.getElementById("reabrirConciliacion").hidden = !ultima;
  document.getElementById("ultimaConciliacion").textContent = ultima
    ? "Última: " + new Date(ultima.fecha + "T00:00:00").toLocaleDateString()
      + " con saldo " + textoMonto(ultima.saldo, banco.moneda)
    : "Esta cuenta todavía no se ha conciliado";

  if (!banco) {
    texto.textContent = "";
    return;
  }

  const enTransito = banco.movimientos.filter(function (mov) {
    return !mov.marcado && !mov.conciliado;
  }).length;

  let mensaje = "Marcado: " + textoMonto(saldoMarcado(banco), banco.moneda)
    + "  |  En tránsito: " + enTransito;
  if (inputExtracto.value !== "") {
    mensaje += "  |  Diferencia: " + textoMonto(diferenciaExtracto(banco), banco.moneda);
  }
  texto.textContent = mensaje;
}

inputExtracto.addEventListener("input", mostrarConciliacion);

// Al cambiar de cuenta, el saldo del extracto ya no sirve
selectBanco.addEventListener("change", function () {
  formConciliacion.reset();
  mostrarConciliacion();
});

// Cerrar: solo si la diferencia es 0
formConciliacion.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const banco = bancos[selectBanco.value];
  if (!banco) {
    return;
  }

  const diferencia = diferenciaExtracto(banco);
  if (diferencia !== 0) {
    alert("Todavía hay una diferencia de " + textoMonto(diferencia, banco.moneda));
    return;
  }

  banco.conciliaciones = banco.conciliaciones || [];
  banco.conciliaciones.push({
    fecha: document.getElementById("extractoFecha").value,
    saldo: Number(inputExtracto.value)
  });

  // Cada movimiento guarda en qué conciliación quedó: 1, 2, 3...
  banco.movimientos.forEach(function (mov) {
    if (mov.marcado) {
      mov.conciliado = banco.conciliaciones.length;
      delete mov.marcado;
    }
  });

  guardarBancos();
  formConciliacion.reset();
  mostrarBancos();
});

// Reabrir la última: sus movimientos vuelven a quedar solo marcados
document.getElementById("reabrirConciliacion").addEventListener("click", function () {
  if (!confirm("¿Reabrir la última conciliación?")) {
    return;
  }

  const banco = bancos[selectBanco.value];
  banco.movimientos.forEach(function (mov) {
    if (mov.conciliado === banco.conciliaciones.length) {
      delete mov.conciliado;
      mov.marcado = true;
    }
  });
  banco.conciliaciones.pop();

  guardarBancos();
  mostrarBancos();
});