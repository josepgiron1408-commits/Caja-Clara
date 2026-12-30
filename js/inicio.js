// La pantalla de Inicio: junta lo más importante de los otros módulos.
// No guarda nada, solo lee y dibuja

// Las cuatro tarjetas de arriba
function mostrarTarjetas() {
  // Vendido hoy: repuestos + servicios
  const vendido = sumarHoy(ventas.concat(servicios));
  document.getElementById("inicioVendido").textContent = "$" + vendido.usd.toFixed(2);
  document.getElementById("inicioVendidoBs").textContent = "Bs " + vendido.bs.toFixed(2);

  // El efectivo que debe haber en la caja
  document.getElementById("inicioCaja").textContent = textoMonto(debeHaber("usd"), "usd");
  document.getElementById("inicioCajaBs").textContent = "y " + textoMonto(debeHaber("bs"), "bs")
    + (cajaDeHoy() ? "" : ". Caja sin abrir");

  // Lo que deben los clientes, y quién pasó su límite
  const deudores = clientes.filter(function (cliente) {
    return saldoDe(cliente) > 0;
  });
  const pasados = deudores.filter(function (cliente) {
    return cliente.limite && saldoDe(cliente) > cliente.limite;
  });
  document.getElementById("inicioDeben").textContent =
    textoMonto(sumarCon(deudores, saldoDe), "usd");

  const notaDeben = document.getElementById("inicioDebenNota");
  notaDeben.classList.toggle("texto-alerta", pasados.length > 0);
  if (pasados.length === 1) {
    notaDeben.textContent = pasados[0].nombre + " pasó su límite";
  } else if (pasados.length > 1) {
    notaDeben.textContent = pasados.length + " clientes pasaron su límite";
  } else {
    notaDeben.textContent = deudores.length === 1 ? "1 cliente" : deudores.length + " clientes";
  }

  // La ganancia del mes, la misma del módulo Ganancia
  const ganancia = calcularMes(diaDeHoy().slice(0, 7)).ganancia;
  const mes = new Date().toLocaleDateString("es", { month: "long" });
  document.getElementById("inicioGananciaTitulo").textContent =
    (ganancia < 0 ? "Pérdida de " : "Ganancia de ") + mes;
  document.getElementById("inicioGanancia").textContent = textoMonto(Math.abs(ganancia), "usd");
}

// El gráfico: lo vendido en los últimos 7 días
function mostrarSemana() {
  const dias = [];
  for (let atras = 6; atras >= 0; atras--) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - atras);
    dias.push({
      nombre: atras === 0 ? "hoy" : fecha.toLocaleDateString("es", { weekday: "short" }),
      total: sumarDia(ventas.concat(servicios), fecha.toDateString()).usd
    });
  }

  // El día que más se vendió mide 180 píxeles; los demás, en proporción
  const mayor = Math.max(...dias.map(function (dia) { return dia.total; }));

  document.getElementById("graficoSemana").innerHTML = dias.map(function (dia) {
    const alto = mayor > 0 ? Math.round(dia.total / mayor * 180) : 0;
    return `
      <div class="dia ${dia.nombre === "hoy" ? "dia-hoy" : ""}">
        <span>$${dia.total.toFixed(0)}</span>
        <div class="barra" style="height: ${Math.max(alto, 2)}px"></div>
        <span>${dia.nombre}</span>
      </div>
    `;
  }).join("");
}

// Los repuestos que tienen menos del mínimo, primero los más urgentes
function mostrarAcabando() {
  const lista = document.getElementById("listaAcabando");
  lista.innerHTML = "";

  const pocos = inventario.filter(function (repuesto) {
    return repuesto.cantidad < STOCK_MINIMO;
  });
  pocos.sort(function (a, b) {
    return a.cantidad - b.cantidad;
  });

  // Mostramos 5 para que la tarjeta no crezca demasiado
  pocos.slice(0, 5).forEach(function (repuesto) {
    const linea = document.createElement("li");
    linea.textContent = repuesto.nombre;

    const cuantos = document.createElement("span");
    cuantos.className = "etiqueta";
    cuantos.textContent = repuesto.cantidad <= 0 ? "Se acabó"
      : (repuesto.cantidad === 1 ? "Queda 1" : "Quedan " + repuesto.cantidad);
    linea.appendChild(cuantos);
    lista.appendChild(linea);
  });

  const nota = document.getElementById("notaAcabando");
  nota.hidden = pocos.length > 0 && pocos.length <= 5;
  nota.textContent = pocos.length === 0
    ? "No hay repuestos por acabarse."
    : "Y " + (pocos.length - 5) + " más.";
}

// "Para hoy": cada módulo llena su bloque y escondemos los que no tienen nada
function mostrarParaHoy() {
  mostrarAvisoConteo();
  mostrarTrabajosDeHoy();
  mostrarLlamadasDeHoy();
  mostrarAvisoEquipos();
  mostrarAvisos();

  let pendientes = 0;
  document.querySelectorAll(".bloque-hoy").forEach(function (bloque) {
    const lista = bloque.querySelector("ul");
    const tieneAlgo = lista
      ? lista.children.length > 0
      : bloque.querySelector(".vencido") !== null;
    bloque.hidden = !tieneAlgo;
    if (tieneAlgo) {
      pendientes++;
    }
  });
  document.getElementById("nadaParaHoy").hidden = pendientes > 0;
}

function mostrarInicio() {
  mostrarTarjetas();
  mostrarSemana();
  mostrarParaHoy();
  mostrarAcabando();
  mostrarResumen();
}

// Al entrar a Inicio, todo se calcula de nuevo
document.querySelector('nav button[data-ir="inicio"]').addEventListener("click", mostrarInicio);

mostrarInicio();