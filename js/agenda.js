const formAgenda = document.getElementById("formAgenda");
const agendaCliente = document.getElementById("agendaCliente");
const agendaTelefono = document.getElementById("agendaTelefono");
const agendaTrabajo = document.getElementById("agendaTrabajo");
const agendaDia = document.getElementById("agendaDia");
const tablaAgenda = document.getElementById("tablaAgenda");

// Posición del trabajo que estamos cambiando (null = es uno nuevo)
let agendaEditando = null;
// Número del presupuesto que se está agendando (null = ninguno)
let agendaPresupuesto = null;
// Trabajo que se está cobrando en Servicios (null = ninguno)
let trabajoEnCurso = null;

function guardarAgenda() {
  localStorage.setItem("agenda", JSON.stringify(agenda));
}

// ¿Todavía falta hacerlo?
function estaPendiente(trabajo) {
  if (trabajo.estado !== "Pendiente") {
    return false;
  }
  // Si viene de un presupuesto, manda el estado del presupuesto
  const presupuesto = presupuestos.find(function (p) {
    return p.numero === trabajo.presupuesto;
  });
  return !presupuesto || (presupuesto.estado !== "Terminado" && presupuesto.estado !== "Rechazado");
}

// Los trabajos pendientes en orden: por día, y al final los que no tienen día
function trabajosPendientes() {
  return agenda.filter(estaPendiente).sort(function (a, b) {
    return (a.dia || "9999").localeCompare(b.dia || "9999");
  });
}

// "sábado 2/1", más "Hoy", "Mañana" o los días de atraso
function textoDia(dia) {
  if (dia === "") {
    return "Por confirmar";
  }
  const fecha = new Date(dia + "T00:00:00");
  const texto = fecha.toLocaleDateString("es", { weekday: "long" })
    + " " + fecha.getDate() + "/" + (fecha.getMonth() + 1);
  const dias = diasPara(dia);

  if (dias === 0) {
    return "Hoy, " + texto;
  }
  if (dias === 1) {
    return "Mañana, " + texto;
  }
  return dias < 0 ? texto + " (atrasado)" : texto;
}

// Los nombres de los técnicos de un trabajo
function nombresTecnicos(trabajo) {
  return trabajo.tecnicos.map(function (i) {
    return empleados[i].nombre;
  }).join(", ") || "Sin técnico";
}

// Dibuja la agenda
function mostrarAgenda() {
  llenarListaClientes();
  tablaAgenda.innerHTML = "";

  trabajosPendientes().forEach(function (trabajo) {
    const i = agenda.indexOf(trabajo);
    const fila = document.createElement("tr");
    fila.classList.toggle("vencido", trabajo.dia !== "" && diasPara(trabajo.dia) < 0);
    fila.innerHTML = `
      <td>
        ${textoDia(trabajo.dia)}
        <span class="precio-bs">${trabajo.hora}</span>
      </td>
      <td>
        ${trabajo.cliente}
        <span class="precio-bs">${trabajo.telefono}</span>
      </td>
      <td>
        ${trabajo.trabajo}
        <span class="precio-bs">${trabajo.direccion}</span>
      </td>
      <td>${nombresTecnicos(trabajo)}</td>
      <td>
        <button class="btn-mini" onclick="hacerTrabajo(${i})">Hecho</button>
        <button class="btn-mini" onclick="cambiarTrabajo(${i})">Cambiar</button>
        <button class="btn-eliminar" onclick="cancelarTrabajo(${i})">Cancelar</button>
      </td>
    `;
    tablaAgenda.appendChild(fila);
  });

  mostrarTrabajosDeHoy();
}

// En Inicio: lo atrasado y lo de hoy
function mostrarTrabajosDeHoy() {
  const lista = document.getElementById("listaTrabajos");
  lista.innerHTML = "";

  const trabajos = trabajosPendientes().filter(function (trabajo) {
    return trabajo.dia !== "" && diasPara(trabajo.dia) <= 0;
  });

  trabajos.forEach(function (trabajo) {
    const linea = document.createElement("li");
    linea.classList.toggle("vencido", diasPara(trabajo.dia) < 0);
    linea.textContent = textoDia(trabajo.dia) + (trabajo.hora ? ", " + trabajo.hora : "")
      + ": " + trabajo.trabajo + " - " + trabajo.cliente + " (" + nombresTecnicos(trabajo) + ")";
    lista.appendChild(linea);
  });

  document.getElementById("sinTrabajos").hidden = trabajos.length > 0;
}

// Marca los técnicos en una lista de ✓
function marcarTecnicos(id, elegidos) {
  document.querySelectorAll("#" + id + " input").forEach(function (casilla) {
    casilla.checked = elegidos.includes(Number(casilla.value));
  });
}

// Si el cliente ya existe, ponemos su teléfono
agendaCliente.addEventListener("change", function () {
  const cliente = clientes.find(function (c) {
    return c.nombre === agendaCliente.value;
  });
  if (cliente && agendaTelefono.value === "") {
    agendaTelefono.value = cliente.telefono || "";
  }
});

// Agendar un trabajo o guardar el cambio
formAgenda.addEventListener("submit", function (evento) {
  evento.preventDefault();
    // ¿Algún técnico está de vacaciones o de permiso ese día?
  if (!tecnicosDisponibles(agendaDia.value, tecnicosElegidos("agendaTecnicos"))) {
    return;
  }
  const trabajo = {
    cliente: agendaCliente.value.trim(),
    telefono: agendaTelefono.value.trim(),
    direccion: document.getElementById("agendaDireccion").value.trim(),
    trabajo: agendaTrabajo.value.trim(),
    dia: agendaDia.value,
    hora: document.getElementById("agendaHora").value.trim(),
    tecnicos: tecnicosElegidos("agendaTecnicos"),
    presupuesto: agendaPresupuesto,
    estado: "Pendiente"
  };

  if (agendaEditando === null) {
    agenda.push(trabajo);
  } else {
        // Conserva lo que no está en el formulario: el contrato y su precio
    agenda[agendaEditando] = Object.assign({}, agenda[agendaEditando], trabajo);
  }

  guardarAgenda();
  salirDeAgenda();
  mostrarAgenda();
});

// Carga un trabajo en el formulario: para cambiar el día, la hora o lo que sea
function cambiarTrabajo(i) {
  const trabajo = agenda[i];
  agendaEditando = i;
  agendaPresupuesto = trabajo.presupuesto;

  agendaCliente.value = trabajo.cliente;
  agendaTelefono.value = trabajo.telefono;
  document.getElementById("agendaDireccion").value = trabajo.direccion;
  agendaTrabajo.value = trabajo.trabajo;
  agendaDia.value = trabajo.dia;
  document.getElementById("agendaHora").value = trabajo.hora;
  marcarTecnicos("agendaTecnicos", trabajo.tecnicos);

  mostrarModoAgenda("Cambiar el trabajo de " + trabajo.cliente, "Guardar cambios");
  agendaDia.focus();
}

// Cambia los textos del formulario
function mostrarModoAgenda(titulo, boton) {
  document.getElementById("tituloAgenda").textContent = titulo;
  document.getElementById("guardarAgenda").textContent = boton;
  document.getElementById("salirAgenda").hidden = false;
}

// Deja el formulario listo para un trabajo nuevo
function salirDeAgenda() {
  agendaEditando = null;
  agendaPresupuesto = null;
  formAgenda.reset();
  mostrarModoAgenda("Nuevo trabajo", "Agendar");
  document.getElementById("salirAgenda").hidden = true;
}

document.getElementById("salirAgenda").addEventListener("click", salirDeAgenda);

// El cliente se arrepintió
function cancelarTrabajo(i) {
  if (!confirm("¿Cancelar el trabajo de " + agenda[i].cliente + "?")) {
    return;
  }
  agenda[i].estado = "Cancelado";
  guardarAgenda();
  salirDeAgenda();
  mostrarAgenda();
}

// Desde Presupuestos: agenda un presupuesto aprobado
function agendarPresupuesto(i) {
  const presupuesto = presupuestos[i];
  irA("agenda");
  mostrarAgenda();
  salirDeAgenda();

  // Si ya estaba agendado, lo abrimos para cambiarlo
  const posicion = agenda.findIndex(function (trabajo) {
    return trabajo.presupuesto === presupuesto.numero && trabajo.estado === "Pendiente";
  });
  if (posicion !== -1) {
    cambiarTrabajo(posicion);
    return;
  }

  agendaPresupuesto = presupuesto.numero;
  agendaCliente.value = presupuesto.cliente;
  agendaCliente.dispatchEvent(new Event("change"));
  agendaTrabajo.value = "Presupuesto N° " + presupuesto.numero;
  mostrarModoAgenda("Agendar el presupuesto N° " + presupuesto.numero, "Agendar");
}

// Trabajo hecho: vamos a cobrarlo con los datos ya puestos
function hacerTrabajo(i) {
  const trabajo = agenda[i];

  // Un presupuesto se cobra con su botón Terminar
  if (trabajo.presupuesto !== null) {
    irA("presupuestos");
    marcarTecnicos("terminarTecnicos", trabajo.tecnicos);
    alert("Presiona Terminar en el presupuesto N° " + trabajo.presupuesto);
    return;
  }

  trabajoEnCurso = i;
  irA("servicios");
  document.getElementById("servicioDescripcion").value = trabajo.trabajo;
  document.getElementById("servicioCliente").value = trabajo.cliente;
  document.getElementById("servicioPrecio").value = trabajo.precio || "";
  marcarTecnicos("servicioTecnicos", trabajo.tecnicos);
  document.getElementById("servicioPrecio").focus();
}

// Cuando se registra el servicio, el trabajo sale de la agenda
formServicio.addEventListener("submit", function () {
  if (trabajoEnCurso === null) {
    return;
  }
  agenda[trabajoEnCurso].estado = "Hecho";
  trabajoEnCurso = null;
  guardarAgenda();
  mostrarAgenda();
});

// Si te vas a otra sección sin cobrar, el trabajo sigue pendiente
document.querySelectorAll("nav button").forEach(function (boton) {
  boton.addEventListener("click", function () {
    if (trabajoEnCurso !== null) {
      trabajoEnCurso = null;
      formServicio.reset();
    }
    mostrarAgenda();
  });
});

mostrarAgenda();
