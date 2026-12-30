// Conexión con Supabase
const NUBE_URL = "https://ebrjdaljuvjfvkpmevau.supabase.co";
const NUBE_CLAVE = "sb_publishable_IGVWKqPF9bzq71_9SbEqIA_sfS5F9-G";

const nube = supabase.createClient(NUBE_URL, NUBE_CLAVE);

// Prueba: ¿responde Supabase? (después la borramos)
fetch(NUBE_URL + "/auth/v1/settings", { headers: { apikey: NUBE_CLAVE } })
  .then(function (respuesta) {
    console.log(respuesta.ok ? "Nube conectada" : "Error " + respuesta.status);
  })
  .catch(function () {
    console.log("No se pudo conectar: revisa la URL");
  });