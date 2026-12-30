const reporteMes = document.getElementById("reporteMes");
const CUANTOS = 10; // Los primeros de cada lista
const MESES_REPORTE = 6;

// Si no hay mes elegido, el reporte es de todo el historial
function delPeriodo(lista) {
  return reporteMes.value === "" ? lista : delMes(lista, reporteMes.value);
}

// Junta por nombre: "Ana" y "ana" son la misma
function agrupar(lista, nombreDe, sumar) {
  const grupos = {};
  lista.forEach(function (item) {
    const nombre = (nombreDe(item) || "").trim();
    if (nombre === "") {
      return;
    }
    const clave = nombre.toLowerCase();
    if (!grupos[clave]) {
      grupos[clave] = { nombre: nombre, cantidad: 0, total: 0, ganancia: 0 };
    }
    sumar(grupos[clave], item);
  });
  return Object.values(grupos);
}

// Ordena de mayor a menor y deja los primeros
function mejores(grupos, campo) {
  return grupos.sort(function (a, b) {
    return b[campo] - a[campo];
  }).slice(0, CUANTOS);
}

// Dibuja una tabla, o avisa que no hay nada
function dibujarReporte(id, filas, columnas) {
  document.getElementById(id).innerHTML = filas.length > 0
    ? filas.join("")
    : `<tr><td colspan="${columnas}">Todavía no hay datos</td></tr>`;
}

// Lo más vendido
function reporteRepuestos() {
  const grupos = agrupar(delPeriodo(ventas), function (venta) {
    return venta.nombre;
  }, function (grupo, venta) {
    grupo.cantidad += venta.cantidad;
    grupo.total += venta.total;
    grupo.ganancia += gananciaDe(venta) || 0;
  });

    // El gráfico muestra los 5 primeros
  graficoAcostado("graficoVendidos", mejores(grupos, "cantidad").slice(0, 5).map(function (g) {
    return { nombre: g.nombre, valor: g.cantidad, texto: g.cantidad };
  }));

  dibujarReporte("tablaMasVendidos", mejores(grupos, "cantidad").map(function (g) {
    return `<tr><td>${g.nombre}</td><td>${g.cantidad}</td><td>${montoConSigno(g.total)}</td><td>${montoConSigno(g.ganancia)}</td></tr>`;
  }), 4);
}

// Los clientes que más compraron
function reporteClientes() {
  const grupos = agrupar(delPeriodo(ventas.concat(servicios)), function (item) {
    return item.cliente;
  }, function (grupo, item) {
    grupo.cantidad += 1;
    grupo.total += item.total;
  });

  dibujarReporte("tablaMejoresClientes", mejores(grupos, "total").map(function (g) {
    return `<tr><td>${g.nombre}</td><td>${g.cantidad}</td><td>${montoConSigno(g.total)}</td></tr>`;
  }), 3);
}

// Cuánto trabajo hizo cada técnico
function reporteTecnicos() {
  let partes = [];
  delPeriodo(servicios).forEach(function (servicio) {
    partes = partes.concat(servicio.tecnicos || []);
  });

  const grupos = agrupar(partes, function (parte) {
    return parte.nombre;
  }, function (grupo, parte) {
    grupo.cantidad += 1;
    grupo.total += parte.monto;
  });

  dibujarReporte("tablaTecnicos", mejores(grupos, "cantidad").map(function (g) {
    return `<tr><td>${g.nombre}</td><td>${g.cantidad}</td><td>${montoConSigno(g.total)}</td></tr>`;
  }), 3);
}

// La ganancia de los últimos meses, con la misma cuenta de Ganancia
function reporteMeses() {
  const filas = [];
    const meses = [];
  const hoy = new Date(diaDeHoy() + "T00:00:00");

  for (let atras = 0; atras < MESES_REPORTE; atras++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1);
    const cuenta = calcularMes(fecha.toLocaleDateString("sv").slice(0, 7));
    const nombre = fecha.toLocaleDateString("es", { month: "long", year: "numeric" });
        // unshift lo pone al principio: el gráfico va del más viejo al más nuevo
    meses.unshift({
      nombre: fecha.toLocaleDateString("es", { month: "short" }),
      entro: cuenta.entro,
      salio: cuenta.salio,
      ganancia: cuenta.ganancia
    });

    filas.push(`<tr><td>${nombre}</td><td>${montoConSigno(cuenta.entro)}</td><td>${montoConSigno(cuenta.salio)}</td><td>${montoConSigno(cuenta.ganancia)}</td></tr>`);
  }
    graficoMeses(meses);
  dibujarReporte("tablaMeses", filas, 4);
}

function mostrarReportes() {
  reporteRepuestos();
  reporteClientes();
  reporteTecnicos();
  reporteMeses();
}

reporteMes.value = diaDeHoy().slice(0, 7);
reporteMes.addEventListener("change", mostrarReportes);
document.getElementById("reporteTodo").addEventListener("click", function () {
  reporteMes.value = "";
  mostrarReportes();
});

document.querySelector('nav button[data-ir="reportes"]').addEventListener("click", mostrarReportes);
mostrarReportes();
