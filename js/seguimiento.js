const formSeguimiento = document.getElementById("formSeguimiento");
const formLlamada = document.getElementById("formLlamada");
const tablaSeguimiento = document.getElementById("tablaSeguimiento");
const DIAS_LLAMAR = 2; // Un presupuesto sin respuesta se llama a los 2 días
const DIAS_VOLVER = 3; // Después de una llamada, se propone volver en 3
const MOTIVOS = ["Precio", "Demora", "Compró en otro lado", "Ya no lo necesita", "Otro"];

// Posición del cliente al que estamos llamando (null = ninguno)
let llamando = null;

function guardarSeguimientos() {
  localStorage.setItem("seguimientos", JSON.stringify(seguimientos));
}

// Suma días a una fecha
function sumarDias(dia, dias) {
  const fecha = new Date(dia + "T00:00:00");
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toLocaleDateString("sv");
}

// El presupuesto de un seguimiento, si tiene
function presupuestoDe(seguimiento) {
  return presupuestos.find(function (p) {
    return p.numero === seguimiento.presupuesto;
  });
}

// Agrega solos los presupuestos que esperan respuesta
function traerPresupuestos() {
  presupuestos.forEach(function (presupuesto) {
    const yaEsta = seguimientos.some(function (seguimiento) {
      return seguimiento.presupuesto === presupuesto.numero;
    });
    if (presupuesto.estado !== "Pendiente" || yaEsta) {
      return;
    }

    const dia = new Date(presupuesto.fecha).toLocaleDateString("sv");
    seguimientos.push({
      cliente: presupuesto.cliente,
      telefono: "",
      interes: "Presupuesto N° " + presupuesto.numero,
      monto: 0,
      presupuesto: presupuesto.numero,
      proxima: sumarDias(dia, DIAS_LLAMAR),
      notas: [],
      motivo: "",
      estado: "Abierto"
    });
  });
  guardarSeguimientos();
}

// "Abierto", "Compró" o "No compró"
// Si viene de un presupuesto, manda el estado del presupuesto
function estadoSeguimiento(seguimiento) {
  const presupuesto = presupuestoDe(seguimiento);
  if (!presupuesto) {
    return seguimiento.estado;
  }
  if (presupuesto.estado === "Rechazado") {
    return "No compró";
  }
  return presupuesto.estado === "Pendiente" ? "Abierto" : "Compró";
}

function montoSeguimiento(seguimiento) {
  const presupuesto = presupuestoDe(seguimiento);
  return presupuesto ? sumarLineas(presupuesto.lineas, "precio") : seguimiento.monto;
}

function telefonoSeguimiento(seguimiento) {
  const cliente = clientes.find(function (c) {
    return c.nombre === seguimiento.cliente;
  });
  return seguimiento.telefono || (cliente ? cliente.telefono : "") || "Sin teléfono";
}

// Los que faltan por llamar, primero el más atrasado
function porLlamar() {
  return seguimientos.filter(function (seguimiento) {
    return estadoSeguimiento(seguimiento) === "Abierto";
  }).sort(function (a, b) {
    return a.proxima.localeCompare(b.proxima);
  });
}

// Lo último que dijo el cliente
function ultimaNota(seguimiento) {
  const notas = seguimiento.notas;
  if (notas.length === 0) {
    return "Sin llamar todavía";
  }
  return notas[notas.length - 1].texto
    + `<span class="precio-bs">Llamadas: ${notas.length}</span>`;
}

// Dibuja la lista de clientes por llamar
function mostrarSeguimiento() {
  traerPresupuestos();
  llenarListaClientes();
  tablaSeguimiento.innerHTML = "";

  porLlamar().forEach(function (seguimiento) {
    const i = seguimientos.indexOf(seguimiento);
    const fila = document.createElement("tr");
    fila.classList.toggle("vencido", diasPara(seguimiento.proxima) < 0);
    fila.innerHTML = `
      <td>${textoDia(seguimiento.proxima)}</td>
      <td>
        ${seguimiento.cliente}
        <span class="precio-bs">${telefonoSeguimiento(seguimiento)}</span>
      </td>
      <td>
        ${seguimiento.interes}
        <span class="precio-bs">${textoMonto(montoSeguimiento(seguimiento), "usd")}</span>
      </td>
      <td>${ultimaNota(seguimiento)}</td>
      <td>
        <button class="btn-mini" onclick="anotarLlamada(${i})">Llamé</button>
        <button class="btn-mini" onclick="siCompro(${i})">Compró</button>
        <button class="btn-eliminar" onclick="noCompro(${i})">No compró</button>
      </td>
    `;
    tablaSeguimiento.appendChild(fila);
  });

  mostrarResultadosSeguimiento();
  mostrarLlamadasDeHoy();
}

// Cuántos compraron, y por qué no compraron los demás
function mostrarResultadosSeguimiento() {
  const perdidos = seguimientos.filter(function (s) {
    return estadoSeguimiento(s) === "No compró";
  });
  const compraron = seguimientos.filter(function (s) {
    return estadoSeguimiento(s) === "Compró";
  }).length;
  const cerrados = compraron + perdidos.length;

  document.getElementById("totalSeguimiento").textContent = cerrados === 0
    ? "Todavía no hay resultados"
    : "Compraron " + compraron + " de " + cerrados + " (" + Math.round(compraron / cerrados * 100) + "%)";

  const grupos = agrupar(perdidos, function (seguimiento) {
    return seguimiento.motivo || "Sin motivo anotado";
  }, function (grupo, seguimiento) {
    grupo.cantidad += 1;
    grupo.total += montoSeguimiento(seguimiento);
  });

  dibujarReporte("tablaMotivos", mejores(grupos, "cantidad").map(function (g) {
    return `<tr><td>${g.nombre}</td><td>${g.cantidad}</td><td>${textoMonto(g.total, "usd")}</td></tr>`;
  }), 3);
}

// En Inicio: a quién toca llamar hoy, y los atrasados
function mostrarLlamadasDeHoy() {
  const lista = document.getElementById("listaLlamadas");
  lista.innerHTML = "";

  const hoy = porLlamar().filter(function (seguimiento) {
    return diasPara(seguimiento.proxima) <= 0;
  });

  hoy.forEach(function (seguimiento) {
    const linea = document.createElement("li");
    linea.classList.toggle("vencido", diasPara(seguimiento.proxima) < 0);
    linea.textContent = seguimiento.cliente + " (" + telefonoSeguimiento(seguimiento) + "): " + seguimiento.interes;
    lista.appendChild(linea);
  });

  document.getElementById("sinLlamadas").hidden = hoy.length > 0;
}

// Anotar a alguien que preguntó, sin presupuesto
formSeguimiento.addEventListener("submit", function (evento) {
  evento.preventDefault();

  seguimientos.push({
    cliente: document.getElementById("seguimientoCliente").value.trim(),
    telefono: document.getElementById("seguimientoTelefono").value.trim(),
    interes: document.getElementById("seguimientoInteres").value.trim(),
    monto: Number(document.getElementById("seguimientoMonto").value),
    presupuesto: null,
    proxima: document.getElementById("seguimientoProxima").value,
    notas: [],
    motivo: "",
    estado: "Abierto"
  });

  guardarSeguimientos();
  formSeguimiento.reset();
  mostrarSeguimiento();
});

// Abre el formulario para anotar qué dijo
function anotarLlamada(i) {
  llamando = i;
  document.getElementById("tituloLlamada").textContent = "Llamada a " + seguimientos[i].cliente;
  document.getElementById("llamadaProxima").value = sumarDias(diaDeHoy(), DIAS_VOLVER);
  document.getElementById("cajaLlamada").hidden = false;
  document.getElementById("llamadaTexto").focus();
}

function cerrarLlamada() {
  llamando = null;
  formLlamada.reset();
  document.getElementById("cajaLlamada").hidden = true;
}

document.getElementById("salirLlamada").addEventListener("click", cerrarLlamada);

// Guarda lo que dijo y cuándo volver a llamar
formLlamada.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const seguimiento = seguimientos[llamando];
  seguimiento.notas.push({
    fecha: new Date().toISOString(),
    texto: document.getElementById("llamadaTexto").value.trim()
  });
  seguimiento.proxima = document.getElementById("llamadaProxima").value;

  guardarSeguimientos();
  cerrarLlamada();
  mostrarSeguimiento();
});

// Dijo que sí
function siCompro(i) {
  const seguimiento = seguimientos[i];

  // Un presupuesto se aprueba allá, porque hay que apartar el stock
  if (presupuestoDe(seguimiento)) {
    irA("presupuestos");
    alert("Presiona Aprobar en el presupuesto N° " + seguimiento.presupuesto);
    return;
  }

  if (!confirm("¿" + seguimiento.cliente + " compró?")) {
    return;
  }
  seguimiento.estado = "Compró";
  guardarSeguimientos();
  cerrarLlamada();
  mostrarSeguimiento();
}

// Dijo que no: guardamos por qué
function noCompro(i) {
  const seguimiento = seguimientos[i];
  const opciones = MOTIVOS.map(function (motivo, n) {
    return (n + 1) + ". " + motivo;
  }).join("\n");

  const respuesta = prompt("¿Por qué no compró " + seguimiento.cliente + "? Escribe el número:\n" + opciones);
  if (respuesta === null) {
    return;
  }
  const motivo = MOTIVOS[Number(respuesta) - 1];
  if (!motivo) {
    alert("Escribe un número del 1 al " + MOTIVOS.length);
    return;
  }

  seguimiento.motivo = motivo;
  seguimiento.estado = "No compró";
  guardarSeguimientos();

  // Si tenía presupuesto, también queda rechazado
  const presupuesto = presupuestoDe(seguimiento);
  if (presupuesto) {
    cambiarEstado(presupuestos.indexOf(presupuesto), "Rechazado");
  }

  cerrarLlamada();
  mostrarSeguimiento();
}

// Al entrar a Seguimiento o a Inicio, actualizamos
["seguimiento", "inicio"].forEach(function (seccion) {
  document.querySelector('nav button[data-ir="' + seccion + '"]').addEventListener("click", mostrarSeguimiento);
});

mostrarSeguimiento();
