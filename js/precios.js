// ----- Precio al mayor -----

// Lo que se ve en el inventario debajo del precio
function textoMayor(repuesto) {
  if (!repuesto.mayor) {
    return "";
  }
  const pierde = repuesto.costo && repuesto.mayor <= repuesto.costo;
  return `<span class="precio-bs">Mayor ${textoMonto(repuesto.mayor, "usd")}${pierde ? " ⚠ no cubre el costo" : ""}</span>`;
}

// Cambia el precio al mayor de un repuesto (0 = no tiene)
function cambiarMayor(i) {
  const repuesto = inventario[i];
  const respuesta = prompt("Precio al mayor de " + repuesto.nombre
    + " ($). Al detal vale " + textoMonto(repuesto.precio, "usd")
    + " y costó " + textoMonto(repuesto.costo || 0, "usd") + ". Escribe 0 para quitarlo.", repuesto.mayor || "");
  if (respuesta === null) {
    return;
  }

  const mayor = leerMonto(respuesta);
  if (mayor === null) {
    return;
  }
  if (mayor > repuesto.precio) {
    alert("El precio al mayor no puede ser más alto que al detal");
    return;
  }
  if (mayor > 0 && repuesto.minimo && mayor < repuesto.minimo) {
    alert("El precio mínimo es " + textoMonto(repuesto.minimo, "usd") + ". Bájalo primero.");
    return;
  }

  repuesto.mayor = mayor;
  guardar();
  mostrarInventario();
}

// Convierte lo escrito en un monto. Da null si no es válido
function leerMonto(texto) {
  const monto = Number(texto.trim().replace(",", "."));
  if (texto.trim() === "" || !(monto >= 0)) {
    alert("Escribe un número, 0 o más");
    return null;
  }
  return Number(monto.toFixed(2));
}

// ----- Límite de crédito -----

// Cambia cuánto puede deber un cliente (0 = sin límite)
function cambiarLimite(i) {
  const cliente = clientes[i];
  const respuesta = prompt("¿Hasta cuánto puede deber " + cliente.nombre
    + "? ($) Escribe 0 para no poner límite.", cliente.limite || "");
  if (respuesta === null) {
    return;
  }

  const limite = leerMonto(respuesta);
  if (limite === null) {
    return;
  }
  cliente.limite = limite;
  guardarClientes();
  mostrarClientes();
}

// ¿Debe más de lo permitido?
function pasoElLimite(cliente) {
  return Boolean(cliente.limite) && saldoDe(cliente) > cliente.limite;
}

// Revisa ANTES de fiar. Si se pasa del límite, tú decides
// pago es "" si está pagado, o la posición del cliente
function puedeFiar(pago, monto) {
  if (pago === "") {
    return true;
  }
  const cliente = clientes[Number(pago)];
  const quedaria = saldoDe(cliente) + monto;
  if (!cliente.limite || quedaria <= cliente.limite) {
    return true;
  }
  return confirm(cliente.nombre + " puede deber hasta " + textoMonto(cliente.limite, "usd")
    + " y quedaría debiendo " + textoMonto(quedaria, "usd") + ". ¿Fiarle igual?");
}

// Al cambiar entre detal y mayor, cambia el precio de la venta
document.getElementById("ventaLista").addEventListener("change", ponerPrecioVenta);
