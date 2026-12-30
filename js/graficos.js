// Los gráficos de Ganancia y Reportes. Solo dibujan lo que reciben

// Barras acostadas. "datos" es una lista de { nombre, valor, texto }
function graficoAcostado(id, datos) {
  const grafico = document.getElementById(id);
  grafico.innerHTML = "";

  if (datos.length === 0) {
    grafico.textContent = "Todavía no hay datos";
    return;
  }

  // La más larga ocupa el 100%; las demás, en proporción
  const mayor = Math.max(...datos.map(function (dato) { return dato.valor; }));

  datos.forEach(function (dato) {
    const fila = document.createElement("div");
    fila.className = "fila-grafico";
    fila.innerHTML = `
      <span class="nombre-grafico"></span>
      <div class="riel"><div class="relleno" style="width: ${dato.valor / mayor * 100}%"></div></div>
      <strong>${dato.texto}</strong>
    `;
    fila.querySelector(".nombre-grafico").textContent = dato.nombre;
    grafico.appendChild(fila);
  });
}

// En qué se fue el dinero del mes, de mayor a menor
function graficoCostos(cuenta) {
  const datos = [
    { nombre: "Costo de los repuestos", valor: cuenta.costo },
    { nombre: "Gastos de caja", valor: cuenta.gastos },
    { nombre: "Gastos programados", valor: cuenta.programados },
    { nombre: "Mantenimiento", valor: cuenta.mantenimiento },
    { nombre: "Nómina", valor: cuenta.nomina },
    { nombre: "Comisiones del banco", valor: cuenta.banco },
    { nombre: "Garantías", valor: cuenta.garantias },
    { nombre: "Daños", valor: cuenta.danos },
    { nombre: "Faltó en el conteo", valor: cuenta.conteo }
  ].filter(function (dato) {
    return dato.valor > 0;
  });

  datos.sort(function (a, b) {
    return b.valor - a.valor;
  });
  datos.forEach(function (dato) {
    dato.texto = textoMonto(dato.valor, "usd");
  });
  graficoAcostado("graficoCostos", datos);
}

// Dos columnas por mes: lo vendido y lo que costó.
// "meses" es una lista de { nombre, entro, salio, ganancia }
function graficoMeses(meses) {
  let mayor = 0;
  meses.forEach(function (mes) {
    mayor = Math.max(mayor, mes.entro, mes.salio);
  });

  // El monto más grande mide 160 píxeles
  function alto(monto) {
    return mayor > 0 ? Math.max(Math.round(monto / mayor * 160), 2) : 2;
  }

  document.getElementById("graficoMeses").innerHTML = meses.map(function (mes) {
    const signo = mes.ganancia < 0 ? "-$" : "$";
    return `
      <div class="dia">
        <div class="par">
          <div class="barra barra-vendido" style="height: ${alto(mes.entro)}px"></div>
          <div class="barra" style="height: ${alto(mes.salio)}px"></div>
        </div>
        <span>${mes.nombre}</span>
        <strong class="${mes.ganancia < 0 ? "texto-alerta" : ""}">${signo}${Math.abs(mes.ganancia).toFixed(0)}</strong>
      </div>
    `;
  }).join("");
}