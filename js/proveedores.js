const tablaProveedores = document.getElementById("tablaProveedores");
const listaProveedores = document.getElementById("listaProveedores");

// Junta las compras a crédito por proveedor
function deudasProveedores() {
  const deudas = [];

  compras.forEach(function (compra) {
    if (compra.pago !== "A crédito") {
      return;
    }

    // Buscamos si ese proveedor ya está en la lista
    let deuda = deudas.find(function (d) {
      return d.nombre.toLowerCase() === compra.proveedor.toLowerCase();
    });
    if (!deuda) {
      deuda = { nombre: compra.proveedor, desde: compra.fecha, total: 0 };
      deudas.push(deuda);
    }
    deuda.total += compra.total;
  });

  return deudas;
}

// Dibuja cuánto se le debe a cada proveedor
function mostrarProveedores() {
  tablaProveedores.innerHTML = "";
  let total = 0;

  deudasProveedores().forEach(function (deuda) {
    total += deuda.total;
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${deuda.nombre}</td>
      <td>$${deuda.total.toFixed(2)}</td>
      <td>${new Date(deuda.desde).toLocaleDateString()}</td>
    `;
    tablaProveedores.appendChild(fila);
  });

  document.getElementById("totalProveedores").textContent =
    "Total por pagar: $" + total.toFixed(2);

  llenarListaProveedores();
}

// Sugiere los proveedores ya usados al registrar una compra
function llenarListaProveedores() {
  listaProveedores.innerHTML = "";
  const vistos = [];

  compras.forEach(function (compra) {
    const nombre = compra.proveedor;
    if (!nombre || vistos.includes(nombre.toLowerCase())) {
      return;
    }
    vistos.push(nombre.toLowerCase());
    const opcion = document.createElement("option");
    opcion.value = nombre;
    listaProveedores.appendChild(opcion);
  });
}