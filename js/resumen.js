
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
 
// Dibuja el resumen del día
function mostrarResumen() {
  const repuestos = sumarHoy(ventas);
  const serv = sumarHoy(servicios);
  const hoy = new Date().toDateString();
  document.getElementById("resumenGanancia").textContent = "$" + sumarGanancia(hoy).toFixed(2);
  const total = { usd: repuestos.usd + serv.usd, bs: repuestos.bs + serv.bs };

  document.getElementById("resumenRepuestos").textContent = formato(repuestos);
  document.getElementById("resumenServicios").textContent = formato(serv);
  document.getElementById("resumenTotal").textContent = formato(total);
}