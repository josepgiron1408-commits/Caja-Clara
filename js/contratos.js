const formContrato = document.getElementById("formContrato");
const contratoProxima = document.getElementById("contratoProxima");
const tablaContratos = document.getElementById("tablaContratos");
const FRECUENCIAS = { 1: "Cada mes", 2: "Cada 2 meses", 3: "Cada 3 meses", 6: "Cada 6 meses", 12: "Cada año" };

// Posición del contrato que corregimos (null = es uno nuevo)
let contratoEditando = null;

function guardarContratos() {
  localStorage.setItem("contratos", JSON.stringify(contratos));
}

// Suma meses a una fecha. Si el mes es más corto, usa su último día:
// del 31 de enero pasa al 28 de febrero, y después vuelve al 31
function sumarMeses(dia, meses, diaFijo) {
  const fecha = new Date(dia + "T00:00:00");
  const mes = fecha.getMonth() + meses;
  const ultimoDia = new Date(fecha.getFullYear(), mes + 1, 0).getDate();
  return new Date(fecha.getFullYear(), mes, Math.min(diaFijo, ultimoDia)).toLocaleDateString("sv");
}

// La visita de un contrato que está en la agenda sin hacer
function visitaPendiente(i) {
  return agenda.find(function (trabajo) {
    return trabajo.contrato === i && trabajo.estado === "Pendiente";
  });
}

// Pone en la agenda las visitas que tocan en los próximos días
function pasarContratosALaAgenda() {
  contratos.forEach(function (contrato, i) {
    // Una visita a la vez: hasta que no se haga, no se agrega otra
    if (!contrato.activo || diasPara(contrato.proxima) > DIAS_AVISO || visitaPendiente(i)) {
      return;
    }

    agenda.push({
      cliente: contrato.cliente,
      telefono: contrato.telefono,
      direccion: contrato.direccion,
      trabajo: contrato.trabajo,
      dia: contrato.proxima,
      hora: "",
      tecnicos: contrato.tecnicos,
      presupuesto: null,
      estado: "Pendiente",
      contrato: i,
      precio: contrato.precio
    });

    // Calculamos la siguiente. Si pasó mucho tiempo sin abrir la app,
    // saltamos las viejas para no llenar la agenda
    do {
      contrato.proxima = sumarMeses(contrato.proxima, contrato.meses, contrato.dia);
    } while (diasPara(contrato.proxima) < 0);
  });

  guardarContratos();
  guardarAgenda();
  mostrarAgenda();
}

// Dibuja los contratos
function mostrarContratos() {
  pasarContratosALaAgenda();
  tablaContratos.innerHTML = "";
  let alMes = 0;

  contratos.forEach(function (contrato, i) {
    if (contrato.activo) {
      alMes += contrato.precio / contrato.meses;
    }

    const visita = visitaPendiente(i);
    let proxima = contrato.activo ? textoDia(contrato.proxima) : "-";
    if (visita) {
      proxima = "En agenda: " + textoDia(visita.dia);
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>
        ${contrato.cliente}
        <span class="precio-bs">${contrato.telefono}</span>
      </td>
      <td>
        ${contrato.trabajo}
        <span class="precio-bs">${contrato.direccion}</span>
      </td>
      <td>${FRECUENCIAS[contrato.meses]}</td>
      <td>${textoMonto(contrato.precio, "usd")}</td>
      <td>${proxima}</td>
      <td>
        <button class="btn-mini" onclick="corregirContrato(${i})">Corregir</button>
        <button class="btn-mini" onclick="cambiarContrato(${i})">${contrato.activo ? "Terminar" : "Reactivar"}</button>
      </td>
    `;
    tablaContratos.appendChild(fila);
  });

  document.getElementById("totalContratos").textContent =
    "Los contratos dejan al mes: " + textoMonto(alMes, "usd");
}

// Agregar un contrato o guardar la corrección
formContrato.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const contrato = {
    cliente: document.getElementById("contratoCliente").value.trim(),
    telefono: document.getElementById("contratoTelefono").value.trim(),
    direccion: document.getElementById("contratoDireccion").value.trim(),
    trabajo: document.getElementById("contratoTrabajo").value.trim(),
    meses: Number(document.getElementById("contratoMeses").value),
    precio: Number(document.getElementById("contratoPrecio").value),
    proxima: contratoProxima.value,
    dia: Number(contratoProxima.value.slice(8)),
    tecnicos: tecnicosElegidos("contratoTecnicos"),
    activo: true
  };

  if (contratoEditando === null) {
    contratos.push(contrato);
  } else {
    const anterior = contratos[contratoEditando];
    contrato.activo = anterior.activo;
    // Si no tocaste la fecha, se respeta el día original (por ejemplo, el 31)
    if (contrato.proxima === anterior.proxima) {
      contrato.dia = anterior.dia;
    }
    contratos[contratoEditando] = contrato;
  }

  guardarContratos();
  salirDeContrato();
  mostrarContratos();
});

// Carga un contrato en el formulario
function corregirContrato(i) {
  const contrato = contratos[i];
  contratoEditando = i;

  document.getElementById("contratoCliente").value = contrato.cliente;
  document.getElementById("contratoTelefono").value = contrato.telefono;
  document.getElementById("contratoDireccion").value = contrato.direccion;
  document.getElementById("contratoTrabajo").value = contrato.trabajo;
  document.getElementById("contratoMeses").value = contrato.meses;
  document.getElementById("contratoPrecio").value = contrato.precio;
  contratoProxima.value = contrato.proxima;
  marcarTecnicos("contratoTecnicos", contrato.tecnicos);

  document.getElementById("tituloContrato").textContent = "Corregir el contrato de " + contrato.cliente;
  document.getElementById("guardarContrato").textContent = "Guardar cambios";
  document.getElementById("salirContrato").hidden = false;
}

// Deja el formulario listo para un contrato nuevo
function salirDeContrato() {
  contratoEditando = null;
  formContrato.reset();
  document.getElementById("tituloContrato").textContent = "Nuevo contrato";
  document.getElementById("guardarContrato").textContent = "Agregar contrato";
  document.getElementById("salirContrato").hidden = true;
}

document.getElementById("salirContrato").addEventListener("click", salirDeContrato);

// Termina un contrato o lo reactiva
function cambiarContrato(i) {
  const contrato = contratos[i];

  if (contrato.activo) {
    if (!confirm("¿Terminar el contrato de " + contrato.cliente + "? Su visita pendiente sale de la agenda.")) {
      return;
    }
    const visita = visitaPendiente(i);
    if (visita) {
      visita.estado = "Cancelado";
    }
  } else {
    // Al reactivar, la próxima visita tiene que ser desde hoy
    while (diasPara(contrato.proxima) < 0) {
      contrato.proxima = sumarMeses(contrato.proxima, contrato.meses, contrato.dia);
    }
  }

  contrato.activo = !contrato.activo;
  salirDeContrato();
  mostrarContratos();
}

document.querySelector('nav button[data-ir="contratos"]').addEventListener("click", mostrarContratos);
mostrarContratos();
