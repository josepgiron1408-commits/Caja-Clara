const formNota = document.getElementById("formNota");
const notaDesde = document.getElementById("notaDesde");
const tablaParaNota = document.getElementById("tablaParaNota");
const tablaNotas = document.getElementById("tablaNotas");

// Junta las ventas y los servicios que todavía no están en una nota
function pendientesDeNota() {
  const lista = [];

  ventas.concat(servicios).forEach(function (item) {
    const dia = new Date(item.fecha).toLocaleDateString("sv");
    if (item.nota || dia < notaDesde.value) {
      return;
    }

    // Las ventas tienen nombre; los servicios, descripción
    const esVenta = item.nombre !== undefined;
    lista.push({
      original: item,
      detalle: esVenta ? item.nombre : item.descripcion,
      cantidad: esVenta ? item.cantidad : 1,
      precio: esVenta ? item.precio : item.total
    });
  });
  return lista;
}

// Dibuja lo que se puede poner en la nota, con un ✓ en cada línea
function mostrarParaNota() {
  tablaParaNota.innerHTML = "";

  pendientesDeNota().forEach(function (linea, i) {
    const item = linea.original;
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td><input type="checkbox" value="${i}" onchange="sumarNota()"></td>
      <td>${new Date(item.fecha).toLocaleDateString()}</td>
      <td>${linea.cantidad} x ${linea.detalle}${item.trabajo ? " (" + item.trabajo + ")" : ""}</td>
      <td>${item.cliente || "-"}</td>
      <td>${textoMonto(item.total, "usd")}</td>
    `;
    tablaParaNota.appendChild(fila);
  });

  sumarNota();
}

// Devuelve las líneas marcadas
function lineasMarcadas() {
  const pendientes = pendientesDeNota();
  const marcados = tablaParaNota.querySelectorAll("input:checked");
  return Array.from(marcados).map(function (casilla) {
    return pendientes[Number(casilla.value)];
  });
}

// Muestra el total de lo marcado
function sumarNota() {
  let total = 0;
  lineasMarcadas().forEach(function (linea) {
    total += linea.original.total;
  });
  document.getElementById("totalParaNota").textContent =
    "Total de la nota: " + textoMonto(total, "usd");
}

// Guarda las tres listas que cambia una nota
function guardarNotas() {
  localStorage.setItem("notas", JSON.stringify(notas));
  localStorage.setItem("ventas", JSON.stringify(ventas));
  localStorage.setItem("servicios", JSON.stringify(servicios));
}

// Crear la nota
formNota.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const lineas = lineasMarcadas();
  if (lineas.length === 0) {
    alert("Marca al menos una venta o un servicio");
    return;
  }

  const numero = notas.length + 1;
  const cliente = document.getElementById("notaCliente").value.trim();

  // La nota guarda una copia: si algo cambia después, ella no cambia
  notas.push({
    numero: numero,
    fecha: new Date().toISOString(),
    cliente: cliente,
    documento: document.getElementById("notaDocumento").value.trim(),
    estado: "Vigente",
    lineas: lineas.map(function (linea) {
      return {
        fecha: linea.original.fecha,
        detalle: linea.detalle,
        cantidad: linea.cantidad,
        precio: linea.precio,
        total: linea.original.total,
        tasa: linea.original.tasa
      };
    })
  });

  // Cada venta o servicio recuerda su nota y su cliente
  lineas.forEach(function (linea) {
    linea.original.nota = numero;
    linea.original.cliente = cliente;
  });

  guardarNotas();
  formNota.reset();
  mostrarNotas();
  verNota(notas.length - 1);
});

// Dibuja la lista de notas: la más nueva arriba
function mostrarNotas() {
  llenarListaClientes();
  mostrarParaNota();
  mostrarServicios();
  tablaNotas.innerHTML = "";

  notas.forEach(function (nota, i) {
    const vigente = nota.estado === "Vigente";
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${nota.numero}</td>
      <td>${new Date(nota.fecha).toLocaleDateString()}</td>
      <td>${nota.cliente}</td>
      <td>${textoMonto(totalNota(nota).usd, "usd")}</td>
      <td>${nota.estado}</td>
      <td>
        <button class="btn-mini" onclick="verNota(${i})">Ver</button>
        ${vigente ? `<button class="btn-eliminar" onclick="anularNota(${i})">Anular</button>` : ""}
      </td>
    `;
    tablaNotas.prepend(fila);
  });
}

// Sugiere los clientes que ya existen
function llenarListaClientes() {
  const lista = document.getElementById("listaClientes");
  lista.innerHTML = "";
  clientes.forEach(function (cliente) {
    const opcion = document.createElement("option");
    opcion.value = cliente.nombre;
    lista.appendChild(opcion);
  });
}

// Total en dólares y en bolívares, con la tasa de cada línea
function totalNota(nota) {
  let usd = 0;
  let bs = 0;
  nota.lineas.forEach(function (linea) {
    usd += linea.total;
    bs += linea.total * linea.tasa;
  });
  return { usd: usd, bs: bs };
}

// Anular: el número se queda, y las ventas quedan libres para otra nota
function anularNota(i) {
  const nota = notas[i];
  if (!confirm("¿Anular la nota N° " + nota.numero + "? No se puede deshacer.")) {
    return;
  }

  nota.estado = "Anulada";
  ventas.concat(servicios).forEach(function (item) {
    if (item.nota === nota.numero) {
      delete item.nota;
    }
  });

  guardarNotas();
  mostrarNotas();
  verNota(i);
}

// La hoja para imprimir
function verNota(i) {
  const nota = notas[i];
  const total = totalNota(nota);
  let filas = "";

  nota.lineas.forEach(function (linea) {
    const vence = new Date(venceGarantia(linea.fecha) + "T00:00:00");
    filas += `
      <tr>
        <td>${linea.detalle}</td>
        <td>${linea.cantidad}</td>
        <td>${textoMonto(linea.precio, "usd")}</td>
        <td>${textoMonto(linea.total, "usd")}</td>
        <td>${vence.toLocaleDateString()}</td>
      </tr>`;
  });

  document.getElementById("hojaNota").innerHTML = `
    <h2>${negocio.nombre || "Mi negocio"}</h2>
    ${negocio.rif ? `<p>RIF: ${negocio.rif}</p>` : ""}
    ${negocio.direccion ? `<p>${negocio.direccion}</p>` : ""}
    ${negocio.telefono ? `<p>Teléfono: ${negocio.telefono}</p>` : ""}

    <h2 class="titulo-nota">Nota de entrega N° ${nota.numero}${nota.estado === "Anulada" ? " (ANULADA)" : ""}</h2>
    <p>Fecha: ${new Date(nota.fecha).toLocaleDateString()}</p>
    <p>Cliente: ${nota.cliente}</p>
    ${nota.documento ? `<p>Cédula o RIF: ${nota.documento}</p>` : ""}

    <table>
      <thead>
        <tr><th>Concepto</th><th>Cant.</th><th>Precio</th><th>Total</th><th>Garantía hasta</th></tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
    <p class="total">Total: ${formato(total)}</p>

    <div class="firmas">
      <p>Entregado por</p>
      <p>Recibido por</p>
    </div>
    <p class="aviso-nota">Documento interno. No es una factura fiscal.</p>
  `;
  document.getElementById("vistaNota").hidden = false;
}

// La lista empieza con lo de hoy
notaDesde.value = diaDeHoy();
notaDesde.addEventListener("change", mostrarParaNota);

// Al entrar a la sección, actualizamos todo
document.querySelector('nav button[data-ir="notas"]').addEventListener("click", mostrarNotas);
