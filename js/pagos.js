// Formas de pago, separadas por moneda
const METODOS = {
  "Dólares": ["Efectivo $", "Binance", "Zelle", "Otro $"],
  "Bolívares": ["Efectivo Bs", "Tarjeta", "Pago móvil", "Otro Bs"]
};

// Llena los select de forma de pago, con un grupo por moneda
document.querySelectorAll(".select-metodo").forEach(function (select) {
  Object.keys(METODOS).forEach(function (moneda) {
    const grupo = document.createElement("optgroup");
    grupo.label = moneda;
    METODOS[moneda].forEach(function (metodo) {
      const opcion = document.createElement("option");
      opcion.textContent = metodo;
      grupo.appendChild(opcion);
    });
    select.appendChild(grupo);
  });
});

// Dibuja cuánto entró hoy por cada forma de pago
function mostrarCaja() {
  const tablaCaja = document.getElementById("tablaCaja");
  tablaCaja.innerHTML = "";
  const hoy = new Date().toDateString();
  const metodos = METODOS["Dólares"].concat(METODOS["Bolívares"], "Sin anotar");

  metodos.forEach(function (metodo) {
    const pagos = listaCaja().filter(function (item) {
      return (item.metodo || "Sin anotar") === metodo;
    });
    const total = sumarDia(pagos, hoy);

    // Si no entró nada por aquí, no mostramos la fila
    if (total.usd === 0) {
      return;
    }

    const esBs = METODOS["Bolívares"].includes(metodo);
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${metodo}</td>
      <td>${esBs ? "Bs " + total.bs.toFixed(2) : "$" + total.usd.toFixed(2)}</td>
    `;
    tablaCaja.appendChild(fila);
  });
}