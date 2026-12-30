const botonDescargar = document.getElementById("descargarRespaldo");
const inputRespaldo = document.getElementById("cargarRespaldo");

// Descarga todos los datos en un archivo .json
botonDescargar.addEventListener("click", function () {
  const datos = {
    inventario: inventario,
    ventas: ventas,
    servicios: servicios,
    compras: compras,
    salidas: salidas,
    tasa: tasa,
    clientes: clientes,
    gananciaGeneral: gananciaGeneral,
    movimientos: movimientos,
    presupuestos: presupuestos,
    cajas: cajas,
    gastos: gastos,
    negocio: negocio,
    abonosProveedores: abonosProveedores,
    bancos: bancos,
    empleados: empleados,
    nominas: nominas,
    reclamos: reclamos,
    notas: notas,
    conteos: conteos,
    agenda: agenda,
    contratos: contratos,
    seguimientos: seguimientos,
    equipos: equipos,
    asistencias: asistencias,
    ausencias: ausencias
   };

  const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = "respaldo-caja-clara-" + new Date().toLocaleDateString("sv") + ".json";
  enlace.click();
});

// Carga un respaldo y reemplaza los datos actuales
inputRespaldo.addEventListener("change", async function () {
  const archivo = inputRespaldo.files[0];
  if (!archivo) {
    return;
  }

  let datos;
  try {
    datos = JSON.parse(await archivo.text());
  } catch (error) {
    datos = null;
  }

  // Revisamos que sea un respaldo de verdad ANTES de tocar nada
  if (!datos || !Array.isArray(datos.inventario)) {
    alert("Ese archivo no es un respaldo de Caja Clara");
    inputRespaldo.value = "";
    return;
  }

  if (!confirm("Esto reemplaza TODOS los datos actuales. ¿Continuar?")) {
    inputRespaldo.value = "";
    return;
  }

    ["inventario", "ventas", "servicios", "compras", "salidas", "clientes", "movimientos", "presupuestos","cajas","gastos","abonosProveedores","bancos","empleados","nominas","reclamos","notas","conteos","agenda","contratos","seguimientos","equipos","asistencias","ausencias"].forEach(function (nombre) {
    localStorage.setItem(nombre, JSON.stringify(datos[nombre] || []));
  });
  localStorage.setItem("tasa", datos.tasa || 0);
  localStorage.setItem("gananciaGeneral", datos.gananciaGeneral || 100);

  if (datos.negocio) {
  localStorage.setItem("negocio", JSON.stringify(datos.negocio));
}

  location.reload();
});