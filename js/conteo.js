const conteoCategoria = document.getElementById("conteoCategoria");
const tablaConteo = document.getElementById("tablaConteo");
const tablaDiferencias = document.getElementById("tablaDiferencias");
const tablaConteos = document.getElementById("tablaConteos");

// Lo que vas contando: a cada repuesto le corresponde su cantidad
const contados = new Map();

// Las categorías que hay en el inventario, sin repetir
function categoriasInventario() {
  return Array.from(new Set(inventario.map(function (repuesto) {
    return repuesto.categoria;
  })));
}

// Llena la lista de categorías
function llenarCategoriasConteo() {
  const elegida = conteoCategoria.value;
  conteoCategoria.innerHTML = "<option>Todas</option>";
  categoriasInventario().forEach(function (categoria) {
    const opcion = document.createElement("option");
    opcion.textContent = categoria;
    conteoCategoria.appendChild(opcion);
  });

  conteoCategoria.value = elegida;
  if (conteoCategoria.value === "") {
    conteoCategoria.value = "Todas";
  }
}

// Los repuestos de la categoría elegida
function repuestosAContar() {
  return inventario.filter(function (repuesto) {
    return conteoCategoria.value === "Todas" || repuesto.categoria === conteoCategoria.value;
  });
}

// Dibuja la lista para contar. No muestra lo que dice la app:
// así cuentas de verdad y no copias el número
function mostrarConteo() {
  llenarCategoriasConteo();
  tablaConteo.innerHTML = "";

  repuestosAContar().forEach(function (repuesto) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${repuesto.nombre}</td>
      <td>${repuesto.categoria}</td>
      <td><input type="number" min="0" step="1" placeholder="Contado"></td>
    `;

    const campo = fila.querySelector("input");
    if (contados.has(repuesto)) {
      campo.value = contados.get(repuesto);
    }
    campo.addEventListener("input", function () {
      anotarContado(repuesto, campo.value);
    });
    tablaConteo.appendChild(fila);
  });

  document.getElementById("resultadoConteo").hidden = true;
  mostrarConteos();
  mostrarAvisoConteo();
}

// Guarda lo escrito. Vacío quiere decir "todavía no lo conté"
function anotarContado(repuesto, texto) {
  const cantidad = Number(texto);
  if (texto === "" || !Number.isInteger(cantidad) || cantidad < 0) {
    contados.delete(repuesto);
  } else {
    contados.set(repuesto, cantidad);
  }
  // Si cambias un número, hay que revisar otra vez
  document.getElementById("resultadoConteo").hidden = true;
}

// Compara lo contado con lo que dice la app
function lineasConteo() {
  return repuestosAContar().filter(function (repuesto) {
    return contados.has(repuesto);
  }).map(function (repuesto) {
    return {
      repuesto: repuesto,
      nombre: repuesto.nombre,
      sistema: repuesto.cantidad,
      contado: contados.get(repuesto),
      costo: repuesto.costo || 0
    };
  });
}

// Cuánto vale la diferencia: negativo = falta mercancía
function valorConteo(lineas) {
  let valor = 0;
  lineas.forEach(function (linea) {
    valor += (linea.contado - linea.sistema) * linea.costo;
  });
  return Number(valor.toFixed(2));
}

// Convierte el valor en palabras
function textoValor(valor) {
  if (valor < 0) {
    return "Faltan " + textoMonto(-valor, "usd");
  }
  return valor > 0 ? "Sobran " + textoMonto(valor, "usd") : "Sin diferencia";
}

// Botón "Ver diferencias"
document.getElementById("revisarConteo").addEventListener("click", function () {
  const lineas = lineasConteo();
  if (lineas.length === 0) {
    alert("Escribe la cantidad de al menos un repuesto");
    return;
  }

  const distintas = lineas.filter(function (linea) {
    return linea.contado !== linea.sistema;
  });

  tablaDiferencias.innerHTML = "";
  distintas.forEach(function (linea) {
    const diferencia = linea.contado - linea.sistema;
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${linea.nombre}</td>
      <td>${linea.sistema}</td>
      <td>${linea.contado}</td>
      <td>${diferencia > 0 ? "+" : ""}${diferencia}</td>
      <td>${textoValor(valorConteo([linea]))}</td>
    `;
    tablaDiferencias.appendChild(fila);
  });

  document.getElementById("resumenConteo").textContent =
    "Contados: " + lineas.length + " de " + repuestosAContar().length
    + "  |  Con diferencia: " + distintas.length
    + "  |  " + textoValor(valorConteo(lineas));
  document.getElementById("resultadoConteo").hidden = false;
});

// Botón "Guardar y corregir el stock"
document.getElementById("guardarConteo").addEventListener("click", function () {
  const lineas = lineasConteo();
  const sinContar = repuestosAContar().length - lineas.length;
  let pregunta = "¿Guardar el conteo y corregir el stock?";
  if (sinContar > 0) {
    pregunta = "Hay " + sinContar + " repuestos sin contar; esos no cambian. " + pregunta;
  }
  if (!confirm(pregunta)) {
    return;
  }

  conteos.push({
    fecha: new Date().toISOString(),
    categoria: conteoCategoria.value,
    completo: sinContar === 0,
    lineas: lineas.map(function (linea) {
      return {
        nombre: linea.nombre,
        sistema: linea.sistema,
        contado: linea.contado,
        costo: linea.costo
      };
    })
  });
  localStorage.setItem("conteos", JSON.stringify(conteos));

  // El stock pasa a ser lo que contaste, y queda anotado en movimientos
  lineas.forEach(function (linea) {
    const diferencia = linea.contado - linea.sistema;
    if (diferencia !== 0) {
      linea.repuesto.cantidad = linea.contado;
      anotarMovimiento(linea.repuesto, diferencia, "Conteo físico");
    }
    contados.delete(linea.repuesto);
  });

  guardar();
  mostrarInventario();
  mostrarConteo();
});

// Dibuja los conteos hechos: el más nuevo arriba
function mostrarConteos() {
  tablaConteos.innerHTML = "";
  conteos.forEach(function (conteo) {
    const distintas = conteo.lineas.filter(function (linea) {
      return linea.contado !== linea.sistema;
    });
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(conteo.fecha).toLocaleDateString()}</td>
      <td>${conteo.categoria}${conteo.completo ? "" : " (incompleto)"}</td>
      <td>${conteo.lineas.length}</td>
      <td>${distintas.length}</td>
      <td>${textoValor(valorConteo(conteo.lineas))}</td>
    `;
    tablaConteos.prepend(fila);
  });
}

// Desde qué día vale el conteo: los últimos 3 días del mes
// Si todavía no llegamos, el que toca es el del mes pasado
function inicioConteo() {
  const hoy = new Date(diaDeHoy() + "T00:00:00");
  // En JavaScript, el día 0 es el último del mes anterior; el -2, dos días antes
  let inicio = new Date(hoy.getFullYear(), hoy.getMonth() + 1, -2);
  if (hoy < inicio) {
    inicio = new Date(hoy.getFullYear(), hoy.getMonth(), -2);
  }
  return inicio.toLocaleDateString("sv");
}

// Avisa en Inicio qué categorías faltan por contar
function mostrarAvisoConteo() {
  const inicio = inicioConteo();
  const faltan = categoriasInventario().filter(function (categoria) {
    return !conteos.some(function (conteo) {
      const dia = new Date(conteo.fecha).toLocaleDateString("sv");
      return conteo.completo && dia >= inicio
        && (conteo.categoria === "Todas" || conteo.categoria === categoria);
    });
  });

  const aviso = document.getElementById("avisoConteo");
  aviso.classList.toggle("vencido", faltan.length > 0);
  aviso.textContent = faltan.length > 0
    ? "Conteo de fin de mes. Falta contar: " + faltan.join(", ")
    : "El conteo de fin de mes está al día.";
}

conteoCategoria.addEventListener("change", mostrarConteo);

// Al entrar a Conteo o a Inicio, actualizamos
document.querySelector('nav button[data-ir="conteo"]').addEventListener("click", mostrarConteo);
document.querySelector('nav button[data-ir="inicio"]').addEventListener("click", mostrarAvisoConteo);

mostrarConteo();
