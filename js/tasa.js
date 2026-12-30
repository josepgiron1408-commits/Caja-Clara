// Campo donde se escribe la tasa
const inputTasa = document.getElementById("tasa");
inputTasa.value = tasa || "";

// Cuando cambia la tasa, redibujamos
inputTasa.addEventListener("input", function () {
  tasa = Number(inputTasa.value) || 0;
  mostrarInventario();
});

// Al terminar de escribirla, la guardamos
inputTasa.addEventListener("change", function () {
  guardarDato("tasa", tasa);
});