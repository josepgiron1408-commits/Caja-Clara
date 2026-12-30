const asistenciaDia = document.getElementById("asistenciaDia");
const personalMes = document.getElementById("personalMes");
const diasSemana = document.getElementById("diasSemana");
const formAusencia = document.getElementById("formAusencia");
const formFicha = document.getElementById("formFicha");
const ESTADOS_DIA = ["Vino", "Tarde", "Faltó", "Permiso", "Vacaciones"];

// Posición del empleado con la ficha abierta (null = ninguno)
let fichaDe = null;

// Cuántos días se trabaja por semana: con eso se calcula cuánto vale una falta
function diasDeTrabajo() {
  return negocio.diasSemana || 6;
}

// ----- Asistencia -----

// Las vacaciones o el permiso de un empleado en un día
function ausenciaDe(i, dia) {
  return ausencias.find(function (ausencia) {
    return ausencia.empleado === i && ausencia.desde <= dia && dia <= ausencia.hasta;
  });
}

// Lo que pasó ese día: lo que marcaste, o sus vacaciones o permiso
function estadoDelDia(i, dia) {
  const marca = asistencias.find(function (asistencia) {
    return asistencia.empleado === i && asistencia.dia === dia;
  });
  if (marca) {
    return marca.estado;
  }
  const ausencia = ausenciaDe(i, dia);
  return ausencia ? ausencia.tipo : "";
}

// Guarda lo que pasó. "" borra la marca
function marcarDia(i, dia, estado) {
  asistencias = asistencias.filter(function (asistencia) {
    return !(asistencia.empleado === i && asistencia.dia === dia);
  });
  if (estado !== "") {
    // Guardamos los días de trabajo de hoy: si cambian, las faltas viejas no
    asistencias.push({ dia: dia, empleado: i, estado: estado, dias: diasDeTrabajo() });
  }
  localStorage.setItem("asistencias", JSON.stringify(asistencias));
}

function cambiarDia(i, estado) {
  marcarDia(i, asistenciaDia.value, estado);
  mostrarPersonal();
}

// Dibuja la lista del día
function mostrarAsistencia() {
  const tabla = document.getElementById("tablaAsistencia");
  tabla.innerHTML = "";

  empleados.forEach(function (empleado, i) {
    if (!empleado.activo) {
      return;
    }
    const estado = estadoDelDia(i, asistenciaDia.value);
    let opciones = '<option value="">Sin marcar</option>';
    ESTADOS_DIA.forEach(function (opcion) {
      opciones += `<option ${opcion === estado ? "selected" : ""}>${opcion}</option>`;
    });

    const fila = document.createElement("tr");
    fila.classList.toggle("vencido", estado === "Faltó");
    fila.innerHTML = `
      <td>${empleado.nombre}</td>
      <td>${empleado.cargo}</td>
      <td><select onchange="cambiarDia(${i}, this.value)">${opciones}</select></td>
    `;
    tabla.appendChild(fila);
  });
}

// Marca "Vino" a los que no tienen nada ese día
document.getElementById("todosVinieron").addEventListener("click", function () {
  empleados.forEach(function (empleado, i) {
    if (empleado.activo && estadoDelDia(i, asistenciaDia.value) === "") {
      marcarDia(i, asistenciaDia.value, "Vino");
    }
  });
  mostrarPersonal();
});

// ----- Vacaciones y permisos -----

function llenarSelectAusencia() {
  const select = document.getElementById("ausenciaEmpleado");
  const elegido = select.value;
  select.innerHTML = "";
  empleados.forEach(function (empleado, i) {
    if (empleado.activo) {
      const opcion = document.createElement("option");
      opcion.value = i;
      opcion.textContent = empleado.nombre;
      select.appendChild(opcion);
    }
  });
  if (elegido !== "") {
    select.value = elegido;
  }
}

formAusencia.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const desde = document.getElementById("ausenciaDesde").value;
  const hasta = document.getElementById("ausenciaHasta").value;
  if (hasta < desde) {
    alert("El último día no puede ser antes del primero");
    return;
  }

  ausencias.push({
    empleado: Number(document.getElementById("ausenciaEmpleado").value),
    tipo: document.getElementById("ausenciaTipo").value,
    desde: desde,
    hasta: hasta,
    nota: document.getElementById("ausenciaNota").value.trim()
  });
  localStorage.setItem("ausencias", JSON.stringify(ausencias));
  formAusencia.reset();
  mostrarPersonal();
});

// Dibuja las que no han terminado
function mostrarAusencias() {
  const filas = [];
  ausencias.forEach(function (ausencia, i) {
    if (diasPara(ausencia.hasta) < 0) {
      return;
    }
    filas.push(`<tr>
      <td>${empleados[ausencia.empleado].nombre}</td>
      <td>${ausencia.tipo}<span class="precio-bs">${ausencia.nota}</span></td>
      <td>${textoDia(ausencia.desde).replace(" (atrasado)", "")}</td>
      <td>${textoDia(ausencia.hasta)}</td>
      <td><button class="btn-eliminar" onclick="eliminarAusencia(${i})">Eliminar</button></td>
    </tr>`);
  });
  dibujarReporte("tablaAusencias", filas, 5);
}

function eliminarAusencia(i) {
  if (!confirm("¿Eliminar " + ausencias[i].tipo.toLowerCase() + " de " + empleados[ausencias[i].empleado].nombre + "?")) {
    return;
  }
  ausencias.splice(i, 1);
  localStorage.setItem("ausencias", JSON.stringify(ausencias));
  mostrarPersonal();
}

// Lo usa la agenda: avisa si un técnico no trabaja ese día
function tecnicosDisponibles(dia, elegidos) {
  const ausentes = elegidos.filter(function (i) {
    return dia !== "" && ausenciaDe(i, dia);
  });
  if (ausentes.length === 0) {
    return true;
  }

  const textos = ausentes.map(function (i) {
    return empleados[i].nombre + " (" + ausenciaDe(i, dia).tipo.toLowerCase() + ")";
  });
  return confirm("Ese día no trabaja: " + textos.join(", ") + ". ¿Guardar igual?");
}

// ----- Resumen del mes -----

function mostrarResumenPersonal() {
  const mes = personalMes.value || diaDeHoy().slice(0, 7);
  const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
  const tabla = document.getElementById("tablaPersonal");
  tabla.innerHTML = "";

  empleados.forEach(function (empleado, i) {
    if (!empleado.activo) {
      return;
    }

    // Contamos cada día del mes
    const cuenta = { "Vino": 0, "Tarde": 0, "Faltó": 0, "Permiso": 0, "Vacaciones": 0 };
    for (let n = 1; n <= ultimo; n++) {
      const estado = estadoDelDia(i, mes + "-" + String(n).padStart(2, "0"));
      if (estado !== "") {
        cuenta[estado] += 1;
      }
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>
        ${empleado.nombre}
        <span class="precio-bs">${empleado.telefono || ""}</span>
      </td>
      <td>${cuenta["Vino"] + cuenta["Tarde"]}</td>
      <td>${cuenta["Tarde"]}</td>
      <td>${cuenta["Faltó"]}</td>
      <td>${cuenta["Permiso"]}</td>
      <td>${cuenta["Vacaciones"]}</td>
      <td><button class="btn-mini" onclick="abrirFicha(${i})">Ficha</button></td>
    `;
    tabla.appendChild(fila);
  });
}

// ----- Ficha del empleado -----

function abrirFicha(i) {
  const empleado = empleados[i];
  fichaDe = i;
  document.getElementById("tituloFicha").textContent = "Ficha de " + empleado.nombre;
  document.getElementById("fichaEntrada").value = empleado.entrada || "";
  document.getElementById("fichaTelefono").value = empleado.telefono || "";
  document.getElementById("fichaNota").value = empleado.nota || "";
  document.getElementById("cajaFicha").hidden = false;
}

function cerrarFicha() {
  fichaDe = null;
  document.getElementById("cajaFicha").hidden = true;
}

document.getElementById("salirFicha").addEventListener("click", cerrarFicha);

formFicha.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const empleado = empleados[fichaDe];
  empleado.entrada = document.getElementById("fichaEntrada").value;
  empleado.telefono = document.getElementById("fichaTelefono").value.trim();
  empleado.nota = document.getElementById("fichaNota").value.trim();
  guardarEmpleados();
  cerrarFicha();
  mostrarPersonal();
});

// ----- General -----

function mostrarPersonal() {
  llenarSelectAusencia();
  mostrarAsistencia();
  mostrarAusencias();
  mostrarResumenPersonal();
  mostrarNomina();
}

diasSemana.value = diasDeTrabajo();
diasSemana.addEventListener("change", function () {
  const dias = Number(diasSemana.value);
  if (!Number.isInteger(dias) || dias < 1 || dias > 7) {
    alert("Escribe un número del 1 al 7");
    diasSemana.value = diasDeTrabajo();
    return;
  }
  negocio.diasSemana = dias;
  localStorage.setItem("negocio", JSON.stringify(negocio));
});

asistenciaDia.value = diaDeHoy();
personalMes.value = diaDeHoy().slice(0, 7);
asistenciaDia.addEventListener("change", mostrarPersonal);
personalMes.addEventListener("change", mostrarResumenPersonal);
document.querySelector('nav button[data-ir="personal"]').addEventListener("click", mostrarPersonal);

mostrarPersonal();
