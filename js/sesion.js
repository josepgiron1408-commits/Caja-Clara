const pantallaEntrar = document.getElementById("pantallaEntrar");
const formEntrar = document.getElementById("formEntrar");
const entrarError = document.getElementById("entrarError");
const botonEntrar = document.getElementById("botonEntrar");
const entrarCargando = document.getElementById("entrarCargando");
const botonReintentar = document.getElementById("botonReintentar");

botonReintentar.addEventListener("click", function () {
  location.reload();
});

const botonOtroUsuario = document.getElementById("botonOtroUsuario");

// Hace lo mismo que el botón "Cerrar sesión" del menú
botonOtroUsuario.addEventListener("click", function () {
  document.getElementById("botonSalir").click();
});

const botonMostrar = document.getElementById("botonMostrar");
const entrarClave = document.getElementById("entrarClave");

// Muestra u oculta la contraseña
function verClave(visible) {
  entrarClave.type = visible ? "text" : "password";
  botonMostrar.textContent = visible ? "Ocultar" : "Mostrar";
}

botonMostrar.addEventListener("click", function () {
  verClave(entrarClave.type === "password");
});

// Al abrir: si ya hay sesión mostramos la app; si no, el formulario
async function revisarSesion() {
  const { data } = await nube.auth.getSession();
  formEntrar.hidden = data.session !== null;
  entrarCargando.hidden = data.session === null;

  if (!data.session) {
    return;
  }

  // Hay sesión: traemos los datos antes de mostrar la app
  try {
    pantallaEntrar.hidden = await abrirNube();
  } catch (error) {
    entrarCargando.textContent = "No se pudo abrir: " + error.message;
    botonReintentar.hidden = false;
    botonOtroUsuario.hidden = false;
  }
}

// Entrar con correo y contraseña
formEntrar.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  entrarError.hidden = true;
  botonEntrar.disabled = true;

  const { error } = await nube.auth.signInWithPassword({
    email: document.getElementById("entrarCorreo").value.trim(),
    password: document.getElementById("entrarClave").value
  });

  botonEntrar.disabled = false;

  if (error) {
    entrarError.textContent = error.code === "invalid_credentials"
      ? "Correo o contraseña incorrectos"
      : "No se pudo entrar: " + error.message;
    entrarError.hidden = false;
    return;
  }

  formEntrar.reset();
  verClave(false); // queda oculta para la próxima vez
  revisarSesion();
});

// Cerrar sesión
document.getElementById("botonSalir").addEventListener("click", async function () {
  if (guardando) {
    alert("Espera un momento: se está guardando");
    return;
  }
  await nube.auth.signOut();
  borrarCopia();
  location.reload();
});

revisarSesion();