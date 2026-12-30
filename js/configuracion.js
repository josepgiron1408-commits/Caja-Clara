// Campos del formulario
const formNegocio = document.getElementById("formNegocio");
const negocioNombre = document.getElementById("negocioNombre");
const negocioRif = document.getElementById("negocioRif");
const negocioDireccion = document.getElementById("negocioDireccion");
const negocioTelefono = document.getElementById("negocioTelefono");

// Al abrir, mostramos lo que ya estaba guardado
negocioNombre.value = negocio.nombre;
negocioRif.value = negocio.rif || "";
negocioDireccion.value = negocio.direccion || "";
negocioTelefono.value = negocio.telefono;

// Guarda los datos del negocio
formNegocio.addEventListener("submit", function (evento) {
  evento.preventDefault();
  negocio.nombre = negocioNombre.value.trim();
  negocio.rif = negocioRif.value.trim();
  negocio.direccion = negocioDireccion.value.trim();
  negocio.telefono = negocioTelefono.value.trim();
  localStorage.setItem("negocio", JSON.stringify(negocio));
  alert("Datos guardados");
});