const formEquipo = document.getElementById("formEquipo");
const formMantenimiento = document.getElementById("formMantenimiento");
const tablaEquipos = document.getElementById("tablaEquipos");
const MOTIVOS_BAJA = ["Vendido", "Dañado", "Perdido"];

// Posición del equipo que corregimos, y del que está en mantenimiento
let equipoEditando = null;
let equipoEnMantenimiento = null;

function guardarEquipos() {
  localStorage.setItem("equipos", JSON.stringify(equipos));
}

// Lista de empleados para elegir quién tiene el equipo
function opcionesQuien(equipo) {
  let opciones = '<option value="">En el negocio</option>';
  empleados.forEach(function (empleado, i) {
    // Un empleado de baja solo sale si todavía lo tiene
    if (empleado.activo || equipo.tiene === i) {
      opciones += `<option value="${i}" ${equipo.tiene === i ? "selected" : ""}>${empleado.nombre}</option>`;
    }
  });
  return opciones;
}

// Dibuja los equipos que siguen en el negocio
function mostrarEquipos() {
  tablaEquipos.innerHTML = "";
  let total = 0;

  equipos.forEach(function (equipo, i) {
    if (equipo.estado !== "Activo") {
      return;
    }
    total += equipo.valor;

    const toca = equipo.meses > 0 ? textoDia(equipo.proximo) : "-";
    const fila = document.createElement("tr");
    fila.classList.toggle("vencido", equipo.meses > 0 && diasPara(equipo.proximo) < 0);
    fila.innerHTML = `
      <td>
        ${equipo.nombre}
        <span class="precio-bs">${equipo.tipo}</span>
      </td>
      <td>${textoMonto(equipo.valor, "usd")}</td>
      <td>
        <select onchange="entregarEquipo(${i}, this.value)">${opcionesQuien(equipo)}</select>
        <span class="precio-bs">${equipo.tiene === null ? "" : "Desde " + new Date(equipo.desde).toLocaleDateString()}</span>
      </td>
      <td>${toca}</td>
      <td>
        <button class="btn-mini" onclick="abrirMantenimiento(${i})">Mantenimiento</button>
        <button class="btn-mini" onclick="verEquipo(${i})">Historial</button>
        <button class="btn-mini" onclick="corregirEquipo(${i})">Corregir</button>
        <button class="btn-eliminar" onclick="bajaEquipo(${i})">Dar de baja</button>
      </td>
    `;
    tablaEquipos.appendChild(fila);
  });

  document.getElementById("totalEquipos").textContent = "Valor total: " + textoMonto(total, "usd");
  mostrarAvisoEquipos();
}

// En Inicio: los mantenimientos vencidos o de los próximos días
function mostrarAvisoEquipos() {
  const lista = document.getElementById("listaEquipos");
  lista.innerHTML = "";

  const tocan = equipos.filter(function (equipo) {
    return equipo.estado === "Activo" && equipo.meses > 0 && diasPara(equipo.proximo) <= DIAS_AVISO;
  });

  tocan.forEach(function (equipo) {
    const linea = document.createElement("li");
    linea.classList.toggle("vencido", diasPara(equipo.proximo) < 0);
    linea.textContent = equipo.nombre + ": " + textoDia(equipo.proximo);
    lista.appendChild(linea);
  });

  document.getElementById("sinEquipos").hidden = tocan.length > 0;
}

// Cambia quién lo tiene. "" = vuelve al negocio
function entregarEquipo(i, quien) {
  const equipo = equipos[i];
  const ahora = new Date().toISOString();

  // Cerramos la entrega anterior
  if (equipo.tiene !== null) {
    equipo.entregas[equipo.entregas.length - 1].hasta = ahora;
  }

  equipo.tiene = quien === "" ? null : Number(quien);
  equipo.desde = ahora;
  if (equipo.tiene !== null) {
    equipo.entregas.push({ nombre: empleados[equipo.tiene].nombre, desde: ahora, hasta: "" });
  }

  guardarEquipos();
  mostrarEquipos();
}

// Agregar un equipo o guardar la corrección
formEquipo.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const meses = Number(document.getElementById("equipoMeses").value);
  const proximo = document.getElementById("equipoProximo").value;
  if (meses > 0 && proximo === "") {
    alert("Escribe cuándo toca el próximo mantenimiento");
    return;
  }

  const datos = {
    nombre: document.getElementById("equipoNombre").value.trim(),
    tipo: document.getElementById("equipoTipo").value,
    valor: Number(document.getElementById("equipoValor").value),
    meses: meses,
    proximo: meses > 0 ? proximo : ""
  };

  if (equipoEditando === null) {
    equipos.push(Object.assign(datos, {
      tiene: null,
      desde: "",
      entregas: [],
      mantenimientos: [],
      estado: "Activo"
    }));
  } else {
    // Solo cambia lo del formulario: el historial se queda
    Object.assign(equipos[equipoEditando], datos);
  }

  guardarEquipos();
  salirDeEquipo();
  mostrarEquipos();
});

function corregirEquipo(i) {
  const equipo = equipos[i];
  equipoEditando = i;
  document.getElementById("equipoNombre").value = equipo.nombre;
  document.getElementById("equipoTipo").value = equipo.tipo;
  document.getElementById("equipoValor").value = equipo.valor;
  document.getElementById("equipoMeses").value = equipo.meses;
  document.getElementById("equipoProximo").value = equipo.proximo;
  document.getElementById("tituloEquipo").textContent = "Corregir " + equipo.nombre;
  document.getElementById("guardarEquipo").textContent = "Guardar cambios";
  document.getElementById("salirEquipo").hidden = false;
}

function salirDeEquipo() {
  equipoEditando = null;
  formEquipo.reset();
  document.getElementById("tituloEquipo").textContent = "Nuevo vehículo o herramienta";
  document.getElementById("guardarEquipo").textContent = "Agregar";
  document.getElementById("salirEquipo").hidden = true;
}

document.getElementById("salirEquipo").addEventListener("click", salirDeEquipo);

// Sale del negocio, pero su historial se conserva
function bajaEquipo(i) {
  const equipo = equipos[i];
  const opciones = MOTIVOS_BAJA.map(function (motivo, n) {
    return (n + 1) + ". " + motivo;
  }).join("\n");
  const respuesta = prompt("¿Por qué sale " + equipo.nombre + "? Escribe el número:\n" + opciones);
  if (respuesta === null) {
    return;
  }
  const motivo = MOTIVOS_BAJA[Number(respuesta) - 1];
  if (!motivo) {
    alert("Escribe un número del 1 al " + MOTIVOS_BAJA.length);
    return;
  }

  if (equipo.tiene !== null) {
    entregarEquipo(i, "");
  }
  equipo.estado = motivo;
  guardarEquipos();
  salirDeEquipo();
  cerrarMantenimiento();
  mostrarEquipos();
}

// ----- Mantenimiento -----

function abrirMantenimiento(i) {
  equipoEnMantenimiento = i;
  document.getElementById("tituloMantenimiento").textContent = "Mantenimiento de " + equipos[i].nombre;
  document.getElementById("cajaMantenimiento").hidden = false;
  document.getElementById("mantenimientoDetalle").focus();
}

function cerrarMantenimiento() {
  equipoEnMantenimiento = null;
  formMantenimiento.reset();
  document.getElementById("cajaMantenimiento").hidden = true;
}

document.getElementById("salirMantenimiento").addEventListener("click", cerrarMantenimiento);

// Paga el mantenimiento y calcula cuándo toca el siguiente
formMantenimiento.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const i = equipoEnMantenimiento;
  const equipo = equipos[i];
  const costo = Number(document.getElementById("mantenimientoCosto").value);
  // Si no costó nada, no hay nada que pagar
  const origen = costo > 0 ? document.getElementById("mantenimientoOrigen").value : "Sin costo";

  const fecha = pagarCompra(origen, costo, "Mantenimiento: " + equipo.nombre, "mantenimiento");
  if (!fecha) {
    return;
  }

  equipo.mantenimientos.push({
    fecha: fecha,
    detalle: document.getElementById("mantenimientoDetalle").value.trim(),
    costo: costo,
    origen: origen,
    tocaba: equipo.proximo
  });
  if (equipo.meses > 0) {
    const hoy = diaDeHoy();
    equipo.proximo = sumarMeses(hoy, equipo.meses, Number(hoy.slice(8)));
  }

  guardarEquipos();
  cerrarMantenimiento();
  mostrarEquipos();
  verEquipo(i);
});

// Deshace el último mantenimiento y devuelve el dinero
function deshacerMantenimiento(i) {
  const equipo = equipos[i];
  const ultimo = equipo.mantenimientos[equipo.mantenimientos.length - 1];

  if (!confirm("¿Deshacer el mantenimiento \"" + ultimo.detalle + "\" de " + textoMonto(ultimo.costo, "usd") + "?")) {
    return;
  }
  if (!devolverPago(ultimo.origen, ultimo.fecha, "mantenimiento")) {
    return;
  }

  equipo.mantenimientos.pop();
  equipo.proximo = ultimo.tocaba;
  guardarEquipos();
  mostrarEquipos();
  verEquipo(i);
}

// Muestra quién lo tuvo y qué mantenimientos se le hicieron
function verEquipo(i) {
  const equipo = equipos[i];
  const filas = [];

  equipo.entregas.forEach(function (entrega) {
    const hasta = entrega.hasta === "" ? "hoy" : new Date(entrega.hasta).toLocaleDateString();
    filas.push({
      fecha: entrega.desde,
      html: `<td>Lo tuvo ${entrega.nombre}, hasta ${hasta}</td><td>-</td><td></td>`
    });
  });

  equipo.mantenimientos.forEach(function (mantenimiento, n) {
    const esUltimo = n === equipo.mantenimientos.length - 1;
    filas.push({
      fecha: mantenimiento.fecha,
      html: `<td>${mantenimiento.detalle}</td><td>${textoMonto(mantenimiento.costo, "usd")}</td>
        <td>${esUltimo ? `<button class="btn-eliminar" onclick="deshacerMantenimiento(${i})">Deshacer</button>` : ""}</td>`
    });
  });

  filas.sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha);
  });

  dibujarReporte("tablaHistorialEquipo", filas.map(function (fila) {
    return `<tr><td>${new Date(fila.fecha).toLocaleDateString()}</td>${fila.html}</tr>`;
  }), 4);
  document.getElementById("tituloHistorialEquipo").textContent = "Historial de " + equipo.nombre;
  document.getElementById("historialEquipo").hidden = false;
}

// Al entrar a Equipos o a Inicio, actualizamos
["equipos", "inicio"].forEach(function (seccion) {
  document.querySelector('nav button[data-ir="' + seccion + '"]').addEventListener("click", mostrarEquipos);
});

mostrarEquipos();
