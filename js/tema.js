// Estilo claro u oscuro.
// Este archivo va en el <head>, para que la página ya nazca con su color.

// Pone el estilo: "claro" u "oscuro"
function ponerTema(tema) {
  document.documentElement.dataset.tema = tema;
  localStorage.setItem("tema", tema);
}

// La primera vez abre en claro. Después, en el último que usaste
ponerTema(localStorage.getItem("tema") || "claro");

// El botón todavía no existe cuando se lee este archivo:
// esperamos a que la página termine de cargar
document.addEventListener("DOMContentLoaded", function () {
  const botonTema = document.getElementById("botonTema");

  // El botón dice a qué estilo vas a cambiar
  function escribirBoton() {
    const esOscuro = document.documentElement.dataset.tema === "oscuro";
    botonTema.textContent = esOscuro ? "☀ Modo claro" : "☾ Modo oscuro";
  }

  botonTema.addEventListener("click", function () {
    const esOscuro = document.documentElement.dataset.tema === "oscuro";
    ponerTema(esOscuro ? "claro" : "oscuro");
    escribirBoton();
  });

  escribirBoton();
});