// Suma una lista en un día (ventas, servicios, compras o abonos)
function sumarDia(lista, dia) {
  let usd = 0;
  let bs = 0;

  lista.forEach(function (item) {
    if (new Date(item.fecha).toDateString() === dia) {
      usd += item.total;
      bs += item.total * item.tasa;
    }
  });

  return { usd: usd, bs: bs };
}

// Lo mismo, pero siempre con HOY
function sumarHoy(lista) {
  return sumarDia(lista, new Date().toDateString());
}

// Suma dos totales {usd, bs}
function sumarTotales(a, b) {
  return { usd: a.usd + b.usd, bs: a.bs + b.bs };
}

// Junta en una sola lista los abonos de todos los clientes
function listaAbonos() {
  const abonos = [];
  clientes.forEach(function (cliente) {
    cliente.movimientos.forEach(function (mov) {
      if (mov.tipo === "Abono") {
        abonos.push({
          fecha: mov.fecha,
          total: mov.monto,
          tasa: mov.tasa,
          metodo: mov.metodo,
          detalle: cliente.nombre + (mov.detalle ? ": " + mov.detalle : "")
        });
      }
    });
  });
  return abonos;
}

// Todo el dinero que ha entrado: lo pagado + los abonos
function listaCaja() {
  const pagado = ventas.concat(servicios).filter(function (item) {
    return !item.porPagar;
  });
  return pagado.concat(listaAbonos());
}

// Dinero que entró en un día
function cajaDelDia(dia) {
  return sumarDia(listaCaja(), dia);
}

// Dibuja el resumen del día
function mostrarResumen() {
  const hoy = new Date().toDateString();
  const repuestos = sumarHoy(ventas);
  const serv = sumarHoy(servicios);
  const porPagar = ventas.concat(servicios).filter(function (item) {
   return item.porPagar; 
  });
  mostrarCaja();
  mostrarEfectivo();
  document.getElementById("resumenRepuestos").textContent = formato(repuestos);
  document.getElementById("resumenServicios").textContent = formato(serv);
  document.getElementById("resumenTotal").textContent = formato(sumarTotales(repuestos, serv));
  document.getElementById("resumenPorPagar").textContent = formato(sumarHoy(porPagar));
  document.getElementById("resumenAbonos").textContent = formato(sumarHoy(listaAbonos()));
  document.getElementById("resumenCaja").textContent = formato(cajaDelDia(hoy));
  document.getElementById("resumenGanancia").textContent = "$" + sumarGanancia(hoy).toFixed(2);
}
