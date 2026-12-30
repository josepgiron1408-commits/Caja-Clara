const botonesMenu = document.querySelectorAll("nav button");
const secciones = document.querySelectorAll("main section");
const tituloSeccion = document.getElementById("tituloSeccion");
const botonesTelefono = document.querySelectorAll("[data-tel]");
const botonMenu = document.getElementById("botonMenu");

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

  // Lo mismo en la barra del teléfono
  botonesTelefono.forEach(function (boton) {
    boton.classList.toggle("activo", boton.dataset.tel === nombre);
  });

  abrirMenu(false);
  localStorage.setItem("seccion", nombre);
}

// En el teléfono el menú tapa la pantalla: true lo abre, false lo cierra
function abrirMenu(abierto) {
  document.body.classList.toggle("menu-abierto", abierto);
  botonMenu.setAttribute("aria-expanded", abierto);
  botonMenu.textContent = abierto ? "Cerrar" : "Menú";
}

botonMenu.addEventListener("click", function () {
  abrirMenu(!document.body.classList.contains("menu-abierto"));
});

// Los botones de la barra presionan el botón del menú que hace lo mismo
botonesTelefono.forEach(function (boton) {
  boton.addEventListener("click", function () {
    document.querySelector('nav button[data-ir="' + boton.dataset.tel + '"]').click();
  });
});

// Cada botón abre su sección
botonesMenu.forEach(function (boton) {
  boton.addEventListener("click", function () {
    irA(boton.dataset.ir);
    window.scrollTo(0, 0);
  });
});

// Al abrir, volvemos a la última sección usada
irA(localStorage.getItem("seccion") || "inicio");