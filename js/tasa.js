// Campo donde se escribe la tasa
const inputTasa = document.getElementById("tasa");
inputTasa.value = tasa || "";

// Cuando cambia la tasa, la guardamos y redibujamos
inputTasa.addEventListener("input", function () {
  tasa = Number(inputTasa.value) || 0;
  localStorage.setItem("tasa", tasa);
  mostrarInventario();
});