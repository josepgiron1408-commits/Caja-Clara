const form = document.getElementById("formRepuesto");
const tabla = document.getElementById("tablaInventario");
const buscador = document.getElementById("buscador");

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
         ${repuesto.minimo ? `<span class="precio-bs">Mínimo $${repuesto.minimo.toFixed(2)}</span>` : ""}
      </td>
      <td>
        <button class="btn-mini" onclick="cambiarMinimo(${i})">Mínimo</button>
        <button class="btn-eliminar" onclick="eliminar(${i})">Eliminar</button>
      </td>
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
    costo: Number(document.getElementById("costo").value),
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

// Pone el precio más bajo al que se puede vender
function cambiarMinimo(i) {
  const respuesta = prompt("Precio mínimo para " + inventario[i].nombre + " (0 = sin mínimo)", inventario[i].minimo || 0);

  // null = cancelaron; NaN = no es un número
  if (respuesta === null || isNaN(Number(respuesta))) {
    return;
  }

  inventario[i].minimo = Number(respuesta);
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
}

// Cada vez que se escribe en el buscador, se vuelve a dibujar la tabla
buscador.addEventListener("input", mostrarInventario);

