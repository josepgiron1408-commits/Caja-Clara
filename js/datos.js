// Datos guardados
let inventario = JSON.parse(localStorage.getItem("inventario")) || [];
let ventas = JSON.parse(localStorage.getItem("ventas")) || [];
let servicios = JSON.parse(localStorage.getItem("servicios")) || [];
let tasa = Number(localStorage.getItem("tasa")) || 0;
let compras = JSON.parse(localStorage.getItem("compras")) || [];
let salidas = JSON.parse(localStorage.getItem("salidas")) || [];
let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
let movimientos = JSON.parse(localStorage.getItem("movimientos")) || [];
let presupuestos = JSON.parse(localStorage.getItem("presupuestos")) || [];
let cajas = JSON.parse(localStorage.getItem("cajas")) || [];
let gastos = JSON.parse(localStorage.getItem("gastos")) || [];
let gananciaGeneral = Number(localStorage.getItem("gananciaGeneral")) || 100;
let negocio = JSON.parse(localStorage.getItem("negocio")) || { nombre: "", telefono: "" };
let abonosProveedores = JSON.parse(localStorage.getItem("abonosProveedores")) || [];
let bancos = JSON.parse(localStorage.getItem("bancos")) || [];
let empleados = JSON.parse(localStorage.getItem("empleados")) || [];
let nominas = JSON.parse(localStorage.getItem("nominas")) || [];
let reclamos = JSON.parse(localStorage.getItem("reclamos")) || [];
let notas = JSON.parse(localStorage.getItem("notas")) || [];
let conteos = JSON.parse(localStorage.getItem("conteos")) || [];
let agenda = JSON.parse(localStorage.getItem("agenda")) || [];
let contratos = JSON.parse(localStorage.getItem("contratos")) || [];
let seguimientos = JSON.parse(localStorage.getItem("seguimientos")) || [];
let equipos = JSON.parse(localStorage.getItem("equipos")) || [];
let asistencias = JSON.parse(localStorage.getItem("asistencias")) || [];
let ausencias = JSON.parse(localStorage.getItem("ausencias")) || [];
const STOCK_MINIMO = 3;
const DIAS_AVISO = 7;
const DIAS_GARANTIA = 30;

// Guarda el inventario y actualiza la lista de ventas
function guardar() {
  localStorage.setItem("inventario", JSON.stringify(inventario));
  llenarSelect();
  llenarSelectCompra();
  llenarSelectSalida();
}

// Convierte dólares a bolívares
function enBolivares(dolares) {
  if (tasa === 0) {
    return "";
  }
  return "Bs " + (dolares * tasa).toFixed(2);
}

// Convierte {usd, bs} en texto bonito
function formato(t) {
  return "$" + t.usd.toFixed(2) + "  (Bs " + t.bs.toFixed(2) + ")";
}