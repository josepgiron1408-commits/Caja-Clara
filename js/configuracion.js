// Campos del formulario
const formNegocio = document.getElementById("formNegocio");
const negocioNombre = document.getElementById("negocioNombre");
const negocioTelefono = document.getElementById("negocioTelefono");

// Al abrir, mostramos lo que ya estaba guardado
negocioNombre.value = negocio.nombre;
negocioTelefono.value = negocio.telefono;

// Guarda los datos del negocio
formNegocio.addEventListener("submit", function (evento) {
  evento.preventDefault();
  negocio.nombre = negocioNombre.value.trim();
  negocio.telefono = negocioTelefono.value.trim();
  localStorage.setItem("negocio", JSON.stringify(negocio));
  alert("Datos guardados");
});