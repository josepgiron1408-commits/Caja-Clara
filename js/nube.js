// Conexión con Supabase
const NUBE_URL = "https://ebrjdaljuvjfvkpmevau.supabase.co";
const NUBE_CLAVE = "sb_publishable_IGVWKqPF9bzq71_9SbEqIA_sfS5F9-G";

const nube = supabase.createClient(NUBE_URL, NUBE_CLAVE);

// Todo lo que se guarda en la nube
const NOMBRES = ["inventario", "ventas", "servicios", "tasa", "compras", "salidas",
  "clientes", "movimientos", "presupuestos", "cajas", "gastos", "gananciaGeneral",
  "negocio", "abonosProveedores", "bancos", "empleados", "nominas", "reclamos",
  "notas", "conteos", "agenda", "contratos", "seguimientos", "equipos",
  "asistencias", "ausencias"];

// La versión que tiene esta pantalla de cada lista
const versiones = JSON.parse(localStorage.getItem("versiones")) || {};

const pendientes = new Map(); // lo que falta por subir
let nubeLista = false;        // true cuando ya tenemos lo último
let guardando = false;

const avisoNube = document.getElementById("avisoNube");

// ===== GUARDAR =====

// Reemplaza a localStorage.setItem en todos los módulos
function guardarDato(nombre, valor) {
  const texto = JSON.stringify(valor);

  // Si no cambió nada, no molestamos a la nube
  if (!pendientes.has(nombre) && texto === localStorage.getItem(nombre)) {
    return;
  }

  pendientes.set(nombre, texto);
  // Espera a que termine la función que está guardando,
  // para subir juntos la venta, el stock y la caja
  setTimeout(subirPendientes, 0);
}

async function subirPendientes() {
  if (!nubeLista || guardando || pendientes.size === 0) {
    return;
  }

  guardando = true;
  const lote = Array.from(pendientes);
  pendientes.clear();
  const error = await subirLote(lote);
  guardando = false;

  if (error) {
    await volverALaNube(error);
    return;
  }

  await subirPendientes(); // por si guardaste algo más mientras subía
}

// Sube un grupo de listas. Devuelve el error, o null si salió bien
async function subirLote(lote) {
  const cambios = lote.map(function ([nombre, texto]) {
    return { nombre: nombre, version: versiones[nombre] || 0, valor: JSON.parse(texto) };
  });

  const { error } = await nube.rpc("guardar_datos", { cambios: cambios });
  if (error) {
    return error;
  }

  // Recién ahora está guardado: actualizamos la copia de este navegador
  lote.forEach(function ([nombre, texto]) {
    localStorage.setItem(nombre, texto);
    versiones[nombre] = (versiones[nombre] || 0) + 1;
  });
  anotarVersiones();
  return null;
}

function anotarVersiones() {
  const anteriores = JSON.parse(localStorage.getItem("versiones")) || {};
  localStorage.setItem("versiones", JSON.stringify({ ...anteriores, ...versiones }));
}

// No se pudo guardar: avisamos y mostramos lo que hay de verdad
async function volverALaNube(error) {
  pendientes.clear();
  nubeLista = false;

  if (error.message.includes("SIN_PERMISO")) {
    alert("Tu usuario no tiene permiso para cambiar eso. No se guardó.");
  } else if (error.message.includes("CONFLICTO")) {
    alert("Otra persona guardó cambios al mismo tiempo. Lo último que hiciste no se guardó: revísalo y repítelo.");
  } else {
    alert("No se pudo guardar lo último. Revisa tu internet y si quedó anotado; si no, repítelo.\n\n" + error.message);
  }
  location.reload();
}

// ===== TRAER =====

// Pregunta qué listas tienen una versión más nueva que la nuestra
async function buscarNuevas() {
  const { data, error } = await nube.rpc("leer_datos");
  if (error) {
    throw error;
  }
  return {
    vacia: data.length === 0,
    nombres: data.filter(function (fila) {
      return fila.version > (versiones[fila.nombre] || 0);
    }).map(function (fila) {
      return fila.nombre;
    })
  };
}

// Descarga esas listas y abre la app de nuevo con ellas
async function traer(nombres) {
  const { data, error } = await nube.rpc("leer_datos", { pedidos: nombres });
  if (error) {
    throw error;
  }

  data.forEach(function (fila) {
    localStorage.setItem(fila.nombre, JSON.stringify(fila.valor));
    versiones[fila.nombre] = fila.version;
  });
  anotarVersiones();
  pendientes.clear();
  nubeLista = false;
  location.reload();
}

// Al entrar. Devuelve true si la app ya se puede mostrar
async function abrirNube() {
  const perfil = await nube.from("perfiles").select("negocio, rol").maybeSingle();
  if (perfil.error) {
    throw perfil.error;
  }
  if (!perfil.data) {
    throw new Error("Tu usuario todavía no tiene permiso");
  }

  // Si cambió tu rol, la copia de este navegador ya no sirve: se baja de nuevo
  const rol = perfil.data.rol;
  const rolAnterior = localStorage.getItem("rol");
  if (rolAnterior !== null && rolAnterior !== rol) {
    borrarCopia();
    location.reload();
    return false;
  }
  localStorage.setItem("rol", rol);
  prepararPantalla(rol);

  const nuevas = await buscarNuevas();

  if (nuevas.vacia && rol !== "dueño") {
    throw new Error("El dueño todavía no ha subido los datos");
  }
  if (nuevas.vacia) {
    await subirPrimeraVez();
  } else if (nuevas.nombres.length > 0) {
    await traer(nuevas.nombres);
    return false; // la página se está recargando
  }

  nubeLista = true;
  subirPendientes();
  escucharCambios();
  return true;
}

// style.css esconde lo del dueño cuando el rol es "empleado"
function prepararPantalla(rol) {
  document.documentElement.dataset.rol = rol;

  // Si quedó abierta una sección que no puede ver, vuelve a Inicio
  const abierta = document.querySelector("nav button.activo");
  if (!abierta || getComputedStyle(abierta).display === "none") {
    irA("inicio");
  }
}

// La nube está vacía: subimos lo que hay en este navegador
async function subirPrimeraVez() {
  const lote = NOMBRES.filter(function (nombre) {
    return localStorage.getItem(nombre) !== null;
  }).map(function (nombre) {
    return [nombre, localStorage.getItem(nombre)];
  });

  if (lote.length === 0) {
    return;
  }
  if (!confirm("La nube está vacía. ¿Subir los datos de este navegador?")) {
    throw new Error("No se subieron los datos. Recarga la página para intentarlo de nuevo");
  }

  const error = await subirLote(lote);
  if (error) {
    throw error;
  }
}

// ===== EN VIVO =====

function escucharCambios() {
  nube.channel("datos")
    .on("postgres_changes", { event: "*", schema: "public", table: "datos" }, revisarCambios)
    .subscribe();

  // Al volver a la pestaña también revisamos, por si se cortó la conexión
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      revisarCambios();
    }
  });
}

async function revisarCambios() {
  try {
    const nuevas = await buscarNuevas();

    // Si justo estamos guardando, preguntamos otra vez en un momento
    if (guardando || pendientes.size > 0) {
      setTimeout(revisarCambios, 1000);
      return;
    }
    if (!nubeLista || nuevas.nombres.length === 0) {
      return;
    }

    // No recargamos si estás escribiendo: solo avisamos
    if (hayAlgoEscrito()) {
      avisoNube.hidden = false;
    } else {
      await traer(nuevas.nombres);
    }
  } catch (error) {
    console.log("No se pudo revisar la nube:", error.message);
  }
}

// Marca los formularios que tienen algo escrito
document.addEventListener("input", function (evento) {
  if (evento.target.form) {
    evento.target.form.dataset.escrito = "si";
  }
});
document.addEventListener("reset", function (evento) {
  delete evento.target.dataset.escrito;
});

function hayAlgoEscrito() {
  return document.querySelector("main form[data-escrito]") !== null || borrador.length > 0;
}

document.getElementById("botonActualizar").addEventListener("click", function () {
  location.reload(); // al abrir, abrirNube trae lo nuevo
});

// Si cierras la página mientras se guarda, el navegador pregunta
window.addEventListener("beforeunload", function (evento) {
  if (guardando || (nubeLista && pendientes.size > 0)) {
    evento.preventDefault();
  }
});

// Al cerrar sesión borramos la copia de este navegador.
// Solo si ya está en la nube: sin versiones, nunca se subió
function borrarCopia() {
  if (Object.keys(versiones).length === 0) {
    return;
  }
  NOMBRES.concat("versiones", "rol").forEach(function (nombre) {
    localStorage.removeItem(nombre);
  });
}
