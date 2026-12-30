const formLinea = document.getElementById("formLinea");
const lineaTipo = document.getElementById("lineaTipo");
const lineaRepuesto = document.getElementById("lineaRepuesto");
const lineaNombre = document.getElementById("lineaNombre");
const lineaCantidad = document.getElementById("lineaCantidad");
const lineaCosto = document.getElementById("lineaCosto");
const lineaPrecio = document.getElementById("lineaPrecio");
const presupuestoCliente = document.getElementById("presupuestoCliente");
const DIAS_VALIDO = 7;

// Las líneas que vas agregando, antes de guardar
let borrador = [];
// Posición del presupuesto que corregimos (null = es uno nuevo)
let editando = null;

// Llena las listas de clientes y repuestos
function llenarSelectsPresupuesto() {
  const elegido = presupuestoCliente.value;
  presupuestoCliente.innerHTML = "";
  clientes.forEach(function (cliente) {
    const opcion = document.createElement("option");
    opcion.textContent = cliente.nombre;
    presupuestoCliente.appendChild(opcion);
  });
// Dejamos elegido el mismo cliente de antes
  if (elegido !== "") {
    presupuestoCliente.value = elegido;
  }
  lineaRepuesto.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + repuesto.cantidad + ")";
    lineaRepuesto.appendChild(opcion);
  });

  prepararLinea();
}

// Muestra solo los campos que necesita cada tipo de línea
function prepararLinea() {
  const esRepuesto = lineaTipo.value === "Repuesto";
  const esAfuera = lineaTipo.value === "Pieza de afuera";

  lineaRepuesto.hidden = !esRepuesto;
  lineaNombre.hidden = esRepuesto;
  lineaNombre.required = !esRepuesto;
  lineaCosto.hidden = !esAfuera;
  lineaCosto.required = esAfuera;

  const repuesto = inventario[Number(lineaRepuesto.value)];
  lineaPrecio.value = esRepuesto && repuesto ? repuesto.precio : "";
}

lineaTipo.addEventListener("change", prepararLinea);
lineaRepuesto.addEventListener("change", prepararLinea);

// Pieza de afuera: costo + ganancia general
lineaCosto.addEventListener("input", function () {
  const costo = Number(lineaCosto.value);
  lineaPrecio.value = (costo + costo * gananciaGeneral / 100).toFixed(2);
});

// Suma cantidad x precio (o x costo) de todas las líneas
function sumarLineas(lineas, campo) {
  let total = 0;
  lineas.forEach(function (linea) {
    total += linea.cantidad * linea[campo];
  });
  return total;
}

// Dibuja las líneas que llevas
function mostrarBorrador() {
  const tabla = document.getElementById("tablaBorrador");
  tabla.innerHTML = "";

  borrador.forEach(function (linea, i) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${linea.tipo}</td>
      <td>${linea.cantidad} x ${linea.nombre}</td>
      <td>$${(linea.cantidad * linea.costo).toFixed(2)}</td>
      <td>$${(linea.cantidad * linea.precio).toFixed(2)}</td>
      <td><button class="btn-eliminar" onclick="quitarLinea(${i})">Quitar</button></td>
    `;
    tabla.appendChild(fila);
  });

  document.getElementById("totalBorrador").textContent =
    "Total para el cliente: $" + sumarLineas(borrador, "precio").toFixed(2);
}

function quitarLinea(i) {
  borrador.splice(i, 1);
  mostrarBorrador();
}

// Agregar una línea
formLinea.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const tipo = lineaTipo.value;
  let nombre = lineaNombre.value;
  let costo = tipo === "Pieza de afuera" ? Number(lineaCosto.value) : 0;

  if (tipo === "Repuesto") {
    const repuesto = inventario[Number(lineaRepuesto.value)];
    if (!repuesto) {
      return;
    }
    nombre = repuesto.nombre;
    costo = repuesto.costo || 0;
  }

  borrador.push({
    tipo: tipo,
    nombre: nombre,
    cantidad: Number(lineaCantidad.value),
    costo: costo,
    precio: Number(lineaPrecio.value)
  });

  mostrarBorrador();
  formLinea.reset();
  prepararLinea();
});

// Guardar: crea un presupuesto nuevo o cambia el que estamos corrigiendo
document.getElementById("guardarPresupuesto").addEventListener("click", function () {
  if (presupuestoCliente.value === "" || borrador.length === 0) {
    alert("Elige un cliente y agrega al menos una línea");
    return;
  }

  const i = editando === null ? presupuestos.length : editando;

  presupuestos[i] = {
    numero: i + 1,
    fecha: new Date().toISOString(),
    cliente: presupuestoCliente.value,
    lineas: borrador,
    tasa: tasa,
    estado: "Pendiente"
  };

  salirDeCorreccion();
  cambiarEstado(i, "Pendiente");
  verPresupuesto(i);
});

// Carga un presupuesto en el formulario para corregirlo
function corregir(i) {
  if (borrador.length > 0 && !confirm("Se pierden las líneas que no guardaste. ¿Continuar?")) {
    return;
  }

  editando = i;
  borrador = presupuestos[i].lineas.slice();
  presupuestoCliente.value = presupuestos[i].cliente;

  mostrarBorrador();
  mostrarModo();
  mostrarPresupuestos();
  window.scrollTo(0, 0);
}

// Deja el formulario listo para un presupuesto nuevo
function salirDeCorreccion() {
  editando = null;
  borrador = [];
  mostrarBorrador();
  mostrarModo();
  mostrarPresupuestos();
}

// Cambia los textos según si es nuevo o corrección
function mostrarModo() {
  const corrigiendo = editando !== null;
  document.getElementById("tituloPresupuesto").textContent =
    corrigiendo ? "Corregir presupuesto N° " + presupuestos[editando].numero : "Nuevo presupuesto";
  document.getElementById("guardarPresupuesto").textContent =
    corrigiendo ? "Guardar cambios" : "Guardar presupuesto";
  document.getElementById("cancelarCorreccion").hidden = !corrigiendo;
}

document.getElementById("cancelarCorreccion").addEventListener("click", salirDeCorreccion);

// Hasta qué día valen los precios
function venceEl(presupuesto) {
  const fecha = new Date(presupuesto.fecha);
  fecha.setDate(fecha.getDate() + DIAS_VALIDO);
  fecha.setHours(23, 59, 59);
  return fecha;
}

function estadoDe(presupuesto) {
  if (presupuesto.estado === "Pendiente" && new Date() > venceEl(presupuesto)) {
    return "Vencido";
  }
  return presupuesto.estado;
}

// Cuántas unidades de un repuesto pide un presupuesto
function pedidosEn(presupuesto, nombre) {
  let total = 0;
  presupuesto.lineas.forEach(function (linea) {
    if (linea.tipo === "Repuesto" && linea.nombre === nombre) {
      total += linea.cantidad;
    }
  });
  return total;
}

// Cuántas unidades están apartadas en presupuestos aprobados
function apartadosDe(nombre) {
  let total = 0;
  presupuestos.forEach(function (presupuesto) {
    if (presupuesto.estado === "Aprobado") {
      total += pedidosEn(presupuesto, nombre);
    }
  });
  return total;
}

// Lo que de verdad se puede vender o prestar
function disponibleDe(repuesto) {
  return repuesto.cantidad - apartadosDe(repuesto.nombre);
}

// Cambia el estado, guarda y redibuja
function cambiarEstado(i, estado) {
  presupuestos[i].estado = estado;
  localStorage.setItem("presupuestos", JSON.stringify(presupuestos));
  guardar();
  mostrarInventario();
  mostrarPresupuestos();
}

// El cliente dijo que sí: revisamos el stock y lo apartamos
function aprobar(i) {
  const presupuesto = presupuestos[i];

  if (estadoDe(presupuesto) === "Vencido" &&
      !confirm("Este presupuesto está vencido. ¿Aprobarlo con los mismos precios?")) {
    return;
  }

  // Buscamos una línea que no se pueda cubrir con lo disponible
  const falta = presupuesto.lineas.find(function (linea) {
    if (linea.tipo !== "Repuesto") {
      return false;
    }
    const repuesto = inventario.find(function (r) {
      return r.nombre === linea.nombre;
    });
    return !repuesto || pedidosEn(presupuesto, linea.nombre) > disponibleDe(repuesto);
  });

  if (falta) {
    alert("No hay suficiente stock disponible de " + falta.nombre);
    return;
  }

  cambiarEstado(i, "Aprobado");
}

// El cliente dijo que no, o se arrepintió después de aprobar
function rechazar(i) {
  if (confirm("¿Rechazar el presupuesto N° " + presupuestos[i].numero + "?")) {
    cambiarEstado(i, "Rechazado");
  }
}

// Trabajo terminado: descuenta el stock y pasa todo a ventas y servicios
function terminar(i) {
  const presupuesto = presupuestos[i];
  const trabajo = "Presupuesto N° " + presupuesto.numero;
  const forma = document.getElementById("terminarPago").value;
  const metodo = document.getElementById("terminarMetodo").value;
  const elegidos = tecnicosElegidos("terminarTecnicos");
  const nombres = elegidos.map(function (e) {
    return empleados[e].nombre;
  }).join(", ");

  // Busca un repuesto del inventario por su nombre
  function buscar(nombre) {
    return inventario.find(function (r) {
      return r.nombre === nombre;
    });
  }

  // Revisamos TODO antes de cambiar algo
  const falta = presupuesto.lineas.find(function (linea) {
    if (linea.tipo !== "Repuesto") {
      return false;
    }
    const repuesto = buscar(linea.nombre);
    return !repuesto || pedidosEn(presupuesto, linea.nombre) > repuesto.cantidad;
  });

  if (falta) {
    alert("No hay suficiente stock de " + falta.nombre);
    return;
  }

  const total = sumarLineas(presupuesto.lineas, "precio");
  const pregunta = "¿Terminar el " + trabajo + " de " + presupuesto.cliente + "?\n"
    + "Total: $" + total.toFixed(2) + "\n"
        + forma + (forma === "Pagado" ? " - " + metodo : "") + "\n"
    + "Técnicos: " + (nombres || "ninguno");

  if (!confirm(pregunta)) {
    return;
  }

  // "" = pagado; un número = la posición del cliente que queda debiendo
  let pago = "";
  if (forma === "Por pagar") {
    pago = clientes.findIndex(function (cliente) {
      return cliente.nombre === presupuesto.cliente;
    });
  }
   if (!puedeFiar(pago, total)) {
    return;
  }

  presupuesto.lineas.forEach(function (linea) {
    if (linea.tipo === "Mano de obra") {
      registrarServicio(linea.nombre + " (" + trabajo + ")", presupuesto.cliente,
        linea.cantidad * linea.precio, pago, metodo,elegidos);
    } else if (linea.tipo === "Repuesto") {
      const repuesto = buscar(linea.nombre);
      repuesto.cantidad -= linea.cantidad;
      anotarMovimiento(repuesto, -linea.cantidad, "Servicio", trabajo);
      registrarVenta(repuesto, linea.cantidad, linea.precio, trabajo, pago, metodo);
    } else {
      // Pieza de afuera: se vende, pero nunca estuvo en el inventario
      registrarVenta(linea, linea.cantidad, linea.precio, trabajo, pago, metodo);
    }
  });

  cambiarEstado(i, "Terminado");
  llenarTecnicos();
  mostrarVentas();
  mostrarServicios();
  mostrarResumen();
  mostrarHistorial();
}

// Dibuja la lista de presupuestos
function mostrarPresupuestos() {
  const tabla = document.getElementById("tablaPresupuestos");
  tabla.innerHTML = "";

  presupuestos.forEach(function (presupuesto, i) {
    const fila = document.createElement("tr");
        let botones = `<button class="btn-mini" onclick="verPresupuesto(${i})">Ver</button>`;
    if (presupuesto.estado === "Aprobado") {
      botones += `<button class="btn-mini" onclick="terminar(${i})">Terminar</button>`;
       botones += `<button class="btn-mini" onclick="agendarPresupuesto(${i})">Agendar</button>`;
    }
    if (presupuesto.estado === "Pendiente") {
      botones += `<button class="btn-mini" onclick="aprobar(${i})">Aprobar</button>`;
    }
    if (presupuesto.estado === "Pendiente" || presupuesto.estado === "Aprobado") {
      botones += `<button class="btn-mini" onclick="rechazar(${i})">Rechazar</button>`;
    }
    if (presupuesto.estado !== "Terminado") {
      botones += `<button class="btn-mini" onclick="corregir(${i})">Corregir</button>`;
    }
    if (i === editando) {
      botones = "Corrigiendo...";
    }
    fila.innerHTML = `
      <td>${presupuesto.numero}</td>
      <td>${new Date(presupuesto.fecha).toLocaleDateString()}</td>
      <td>${presupuesto.cliente}</td>
      <td>$${sumarLineas(presupuesto.lineas, "precio").toFixed(2)}</td>
      <td>${estadoDe(presupuesto)}</td>
      <td>${botones}</td>
    `;
    tabla.appendChild(fila);
  });
}

// La "foto de la libreta": lo que ve el cliente, sin costos
function verPresupuesto(i) {
  const presupuesto = presupuestos[i];
  const total = sumarLineas(presupuesto.lineas, "precio");
  let filas = "";

  presupuesto.lineas.forEach(function (linea) {
    filas += `
      <tr>
        <td>${linea.nombre}</td>
        <td>${linea.cantidad}</td>
        <td>$${linea.precio.toFixed(2)}</td>
        <td>$${(linea.cantidad * linea.precio).toFixed(2)}</td>
      </tr>`;
  });

  document.getElementById("hojaCliente").innerHTML = `
    <h2>${negocio.nombre || "Presupuesto"}</h2>
<p>${negocio.telefono ? "Teléfono: " + negocio.telefono : ""}</p>
    <p>Presupuesto N° ${presupuesto.numero}</p>
    <p>Cliente: ${presupuesto.cliente}</p>
    <p>Fecha: ${new Date(presupuesto.fecha).toLocaleDateString()}</p>
    <table>
      <thead><tr><th>Concepto</th><th>Cant.</th><th>Precio</th><th>Total</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <p class="total">Total: $${total.toFixed(2)}</p>
    <p>Precios válidos hasta el ${venceEl(presupuesto).toLocaleDateString()}</p>
  `;
  document.getElementById("vistaCliente").hidden = false;
}

// Al entrar a la sección, actualizamos las listas
document.querySelector('nav button[data-ir="presupuestos"]').addEventListener("click", llenarSelectsPresupuesto);

llenarSelectsPresupuesto();
mostrarBorrador();
mostrarPresupuestos();