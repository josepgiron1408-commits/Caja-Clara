const botonesMenu = document.querySelectorAll("nav button");
const secciones = document.querySelectorAll("main section");

// Muestra solo las tarjetas de una sección y esconde las demás
function irA(nombre) {
  secciones.forEach(function (seccion) {
    seccion.hidden = seccion.dataset.seccion !== nombre;
  });

  // Pinta el botón de la sección abierta
  botonesMenu.forEach(function (boton) {
    boton.classList.toggle("activo", boton.dataset.ir === nombre);
  });

  localStorage.setItem("seccion", nombre);
}

// Cada botón abre su sección
botonesMenu.forEach(function (boton) {
  boton.addEventListener("click", function () {
    irA(boton.dataset.ir);
  });
});

// Al abrir, volvemos a la última sección usada
irA(localStorage.getItem("seccion") || "inicio");