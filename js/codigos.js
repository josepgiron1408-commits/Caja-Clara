// Un lector de código de barras funciona como un teclado:
// escribe los números y al final presiona Enter

// Busca un repuesto por su código
function repuestoConCodigo(codigo) {
  return inventario.find(function (repuesto) {
    return repuesto.codigo && repuesto.codigo.toLowerCase() === codigo.toLowerCase();
  });
}

// Pone, cambia o quita el código de un repuesto
function cambiarCodigo(i) {
  const repuesto = inventario[i];
  const respuesta = prompt("Escanea o escribe el código de " + repuesto.nombre
    + ". Déjalo vacío para quitarlo.", repuesto.codigo || "");
  if (respuesta === null) {
    return;
  }

  const codigo = respuesta.trim();
  const otro = codigo === "" ? undefined : repuestoConCodigo(codigo);
  if (otro && otro !== repuesto) {
    alert("Ese código ya lo tiene " + otro.nombre);
    return;
  }

  repuesto.codigo = codigo;
  guardar();
  mostrarInventario();
}

// Prepara un campo para escanear: al presionar Enter busca el repuesto
// y llama a la función "usar" con lo que encontró
function conectarLector(id, usar) {
  const campo = document.getElementById(id);

  campo.addEventListener("keydown", function (evento) {
    if (evento.key !== "Enter") {
      return;
    }
    evento.preventDefault();

    const codigo = campo.value.trim();
    campo.value = "";
    if (codigo === "") {
      return;
    }

    const repuesto = repuestoConCodigo(codigo);
    if (!repuesto) {
      alert("Ningún repuesto tiene el código " + codigo + ". Agrégalo desde Inventario.");
      return;
    }
    usar(repuesto);
  });
}

// Ventas: elige el repuesto. Si lo escaneas otra vez, suma 1
conectarLector("ventaCodigo", function (repuesto) {
  if (disponibleDe(repuesto) <= 0) {
    alert("No queda " + repuesto.nombre);
    return;
  }

  const cantidad = document.getElementById("ventaCantidad");
  const posicion = String(inventario.indexOf(repuesto));
  const esElMismo = selectVenta.value === posicion && cantidad.value !== "";

  if (esElMismo) {
    cantidad.value = Number(cantidad.value) + 1;
    mostrarTotalVenta();
    return;
  }
  selectVenta.value = posicion;
  cantidad.value = 1;
  ponerPrecioVenta();
});

// Compras: elige el repuesto y pasa a la cantidad
conectarLector("compraCodigo", function (repuesto) {
  selectCompra.value = String(inventario.indexOf(repuesto));
  mostrarCamposNuevo();
  document.getElementById("compraCantidad").focus();
});

// Conteo: cada vez que escaneas una pieza, suma 1
conectarLector("conteoCodigo", function (repuesto) {
  const total = (contados.get(repuesto) || 0) + 1;
  contados.set(repuesto, total);

  // Si es de otra categoría, mostramos todas para que se vea
  if (!repuestosAContar().includes(repuesto)) {
    conteoCategoria.value = "Todas";
  }
  mostrarConteo();
  document.getElementById("ultimoEscaneado").textContent = repuesto.nombre + ": " + total;
});
