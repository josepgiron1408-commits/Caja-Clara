// 1. Buscamos los elementos de la página por su id
const form = document.getElementById("formRepuesto");
const tabla = document.getElementById("tablaInventario");
const buscador = document.getElementById("buscador");
const inputTasa = document.getElementById("tasa");
const formVenta = document.getElementById("formVenta");
const selectVenta = document.getElementById("ventaRepuesto");
const tablaVentas = document.getElementById("tablaVentas");
const formServicio = document.getElementById("formServicio");
const tablaServicios = document.getElementById("tablaServicios");


// 2. Cargamos los datos guardados
let inventario = JSON.parse(localStorage.getItem("inventario")) || [];
let ventas = JSON.parse(localStorage.getItem("ventas")) || [];
let tasa = Number(localStorage.getItem("tasa")) || 0;
let servicios = JSON.parse(localStorage.getItem("servicios")) || [];
inputTasa.value = tasa || "";
const STOCK_MINIMO = 3;

// 3. Función que guarda el inventario en el navegador
function guardar() {
  localStorage.setItem("inventario", JSON.stringify(inventario));
}

// Convierte dólares a bolívares
function enBolivares(dolares) {
  if (tasa === 0) {
    return "";
  }
  return "Bs " + (dolares * tasa).toFixed(2);
}

// 4. Función que dibuja la tabla
function mostrarInventario() {
  tabla.innerHTML = "";
  let total = 0;
  let totalGeneral = 0;
  const texto = buscador.value.toLowerCase();

  inventario.forEach(function (repuesto, i) {
    // Este se suma SIEMPRE (antes del return)
    totalGeneral += repuesto.cantidad * repuesto.precio;

    // Si el nombre no contiene lo que se escribió, saltamos este repuesto
    if (!repuesto.nombre.toLowerCase().includes(texto)) {
      return;
    }

    const fila = document.createElement("tr");

    if (repuesto.cantidad < STOCK_MINIMO) {
      fila.classList.add("stock-bajo");
    }

    fila.innerHTML = `
      <td>${repuesto.nombre}</td>
      <td>${repuesto.categoria}</td>
      <td>
        <button class="btn-mini" onclick="cambiarCantidad(${i}, -1)">−</button>
        ${repuesto.cantidad}
        <button class="btn-mini" onclick="cambiarCantidad(${i}, 1)">+</button>
      </td>
      <td>
        $${repuesto.precio.toFixed(2)}
        <span class="precio-bs">${enBolivares(repuesto.precio)}</span>
      </td>
      <td><button class="btn-eliminar" onclick="eliminar(${i})">Eliminar</button></td>
    `;
    tabla.appendChild(fila);

    // Este solo suma lo que se ve (después del return)
    total += repuesto.cantidad * repuesto.precio;
  });

  let mensaje;
  if (texto === "") {
    mensaje = "Valor total del inventario: $" + totalGeneral.toFixed(2);
  } else {
    mensaje = "Filtrado: $" + total.toFixed(2) + "  |  Total: $" + totalGeneral.toFixed(2);
  }

  if (tasa > 0) {
    mensaje += "  (" + enBolivares(totalGeneral) + ")";
  }

  document.getElementById("totalInventario").textContent = mensaje;
}

// 5. Cuando se envía el formulario, agregamos un repuesto
form.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const repuesto = {
    nombre: document.getElementById("nombre").value,
    categoria: document.getElementById("categoria").value,
    cantidad: Number(document.getElementById("cantidad").value),
    precio: Number(document.getElementById("precio").value)
  };

  inventario.push(repuesto);
  guardar();
  mostrarInventario();
  form.reset();
});

// 6. Eliminar un repuesto
function eliminar(i) {
  inventario.splice(i, 1);
  guardar();
  mostrarInventario();
}

// Sumar o restar cantidad
function cambiarCantidad(i, cambio) {
  inventario[i].cantidad += cambio;

  if (inventario[i].cantidad < 0) {
    inventario[i].cantidad = 0;
  }

  guardar();
  mostrarInventario();
  llenarSelect();
}


// Cuando cambia la tasa, la guardamos y redibujamos
inputTasa.addEventListener("input", function () {
  tasa = Number(inputTasa.value) || 0;
  localStorage.setItem("tasa", tasa);
  mostrarInventario();
});

// Cada vez que se escribe en el buscador, se vuelve a dibujar la tabla
buscador.addEventListener("input", mostrarInventario);

// Llena la lista de repuestos del formulario de venta
function llenarSelect() {
  selectVenta.innerHTML = "";
  inventario.forEach(function (repuesto, i) {
    const opcion = document.createElement("option");
    opcion.value = i;
    opcion.textContent = repuesto.nombre + " (quedan " + repuesto.cantidad + ")";
        if (repuesto.cantidad === 0) {
      opcion.disabled = true;
    }
    selectVenta.appendChild(opcion);
  });
}
// Dibuja solo las ventas de HOY
function mostrarVentas() {
  tablaVentas.innerHTML = "";
  const hoy = new Date().toDateString();
  let totalHoy = 0;
  let totalHoyBs = 0;

  ventas.forEach(function (venta) {
    const fecha = new Date(venta.fecha);

    // Si la venta no es de hoy, la saltamos
    if (fecha.toDateString() !== hoy) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${venta.nombre}</td>
      <td>${venta.cantidad}</td>
      <td>
        $${venta.total.toFixed(2)}
        <span class="precio-bs">Bs ${(venta.total * venta.tasa).toFixed(2)}</span>
      </td>
    `;
    totalHoy += venta.total;
    tablaVentas.appendChild(fila);
    totalHoyBs += venta.total*venta.tasa;
  });

  let mensaje = "Total vendido hoy: $" + totalHoy.toFixed(2) + "  (Bs " + totalHoyBs.toFixed(2) + ")";
  document.getElementById("totalVentas").textContent = mensaje;
}

// Dibuja solo los servicios de HOY
function mostrarServicios() {
  tablaServicios.innerHTML = "";
  const hoy = new Date().toDateString();
  let totalHoy = 0;
  let totalHoyBs = 0;

  servicios.forEach(function (servicio) {
    const fecha = new Date(servicio.fecha);

    if (fecha.toDateString() !== hoy) {
      return;
    }

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${fecha.toLocaleTimeString()}</td>
      <td>${servicio.descripcion}</td>
      <td>${servicio.cliente || "-"}</td>
      <td>
        $${servicio.total.toFixed(2)}
        <span class="precio-bs">Bs ${(servicio.total * servicio.tasa).toFixed(2)}</span>
      </td>
    `;
    tablaServicios.appendChild(fila);
    totalHoy += servicio.total;
    totalHoyBs += servicio.total * servicio.tasa;
  });

  document.getElementById("totalServicios").textContent =
    "Total servicios hoy: $" + totalHoy.toFixed(2) + "  (Bs " + totalHoyBs.toFixed(2) + ")";
}

// Registrar una venta
formVenta.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const i = Number(selectVenta.value);
  const cantidad = Number(document.getElementById("ventaCantidad").value);
  const repuesto = inventario[i];

  if (!repuesto) {
    return;
  }

  // No dejamos vender más de lo que hay
  if (cantidad > repuesto.cantidad) {
    alert("No hay suficiente stock. Quedan " + repuesto.cantidad);
    return;
  }

  // Restamos del inventario
  repuesto.cantidad -= cantidad;

  // Guardamos la venta
  const venta = {
    fecha: new Date().toISOString(),
    nombre: repuesto.nombre,
    cantidad: cantidad,
    precio: repuesto.precio,
    total: cantidad * repuesto.precio,
    tasa: tasa
  };
  ventas.push(venta);
  localStorage.setItem("ventas", JSON.stringify(ventas));

  guardar();
  mostrarInventario();
  mostrarVentas();
  mostrarResumen();
  formVenta.reset();
});

// Registrar un servicio (no toca el inventario)
formServicio.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const servicio = {
    fecha: new Date().toISOString(),
    descripcion: document.getElementById("servicioDescripcion").value,
    cliente: document.getElementById("servicioCliente").value,
    total: Number(document.getElementById("servicioPrecio").value),
    tasa: tasa
  };

  servicios.push(servicio);
  localStorage.setItem("servicios", JSON.stringify(servicios));

  mostrarServicios();
  mostrarResumen();
  formServicio.reset();
});
// Suma lo de HOY de cualquier lista (ventas o servicios)
function sumarHoy(lista) {
  const hoy = new Date().toDateString();
  let usd = 0;
  let bs = 0;

  lista.forEach(function (item) {
    if (new Date(item.fecha).toDateString() === hoy) {
      usd += item.total;
      bs += item.total * item.tasa;
    }
  });

  return { usd: usd, bs: bs };
}

// Convierte {usd, bs} en texto bonito
function formato(t) {
  return "$" + t.usd.toFixed(2) + "  (Bs " + t.bs.toFixed(2) + ")";
}

// Dibuja el resumen del día
function mostrarResumen() {
  const repuestos = sumarHoy(ventas);
  const serv = sumarHoy(servicios);
  const total = { usd: repuestos.usd + serv.usd, bs: repuestos.bs + serv.bs };

  document.getElementById("resumenRepuestos").textContent = formato(repuestos);
  document.getElementById("resumenServicios").textContent = formato(serv);
  document.getElementById("resumenTotal").textContent = formato(total);
}

// 7. Al abrir la página, mostramos lo que ya estaba guardado
mostrarInventario();
mostrarVentas();
mostrarServicios();
mostrarResumen();