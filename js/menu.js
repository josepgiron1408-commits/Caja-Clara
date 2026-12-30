const botonesMenu = document.querySelectorAll("nav button");
const secciones = document.querySelectorAll("main section");
const tituloSeccion = document.getElementById("tituloSeccion");

// Muestra solo las tarjetas de una sección y esconde las demás
function irA(nombre) {
  secciones.forEach(function (seccion) {
    seccion.hidden = seccion.dataset.seccion !== nombre;
  });

  // Pinta el botón de la sección abierta
  botonesMenu.forEach(function (boton) {
    const esEste = boton.dataset.ir === nombre;
    boton.classList.toggle("activo", esEste);

    if (esEste) {
      // Escribe su nombre arriba y abre el grupo donde está
      tituloSeccion.textContent = boton.textContent.trim();
      const grupo = boton.closest("details");
      if (grupo) {
        grupo.open = true;
      }
    }
  });

  localStorage.setItem("seccion", nombre);
}

// Cada botón abre su sección
botonesMenu.forEach(function (boton) {
  boton.addEventListener("click", function () {
    irA(boton.dataset.ir);
    window.scrollTo(0, 0);
  });
});

// Al abrir, volvemos a la última sección usada
irA(localStorage.getItem("seccion") || "inicio");