const formEmpleado = document.getElementById("formEmpleado");
const tablaEmpleados = document.getElementById("tablaEmpleados");

// Posición del empleado que corregimos (null = es uno nuevo)
let empleadoEditando = null;

function guardarEmpleados() {
  localStorage.setItem("empleados", JSON.stringify(empleados));
}

// Dibuja la lista de empleados
function mostrarEmpleados() {
  tablaEmpleados.innerHTML = "";

  empleados.forEach(function (empleado, i) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${empleado.nombre}</td>
      <td>${empleado.cargo}</td>
      <td>${empleado.sueldo > 0 ? textoMonto(empleado.sueldo, "usd") : "-"}</td>
      <td>${empleado.comision > 0 ? empleado.comision + "%" : "-"}</td>
      <td>${empleado.activo ? "Activo" : "Inactivo"}</td>
      <td>
        <button class="btn-mini" onclick="corregirEmpleado(${i})">Corregir</button>
        <button class="btn-mini" onclick="cambiarActivo(${i})">${empleado.activo ? "Dar de baja" : "Reactivar"}</button>
      </td>
    `;
    tablaEmpleados.appendChild(fila);
  });
  llenarTecnicos();
  mostrarNomina();  
}

// Agregar un empleado o guardar la corrección
formEmpleado.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const sueldo = Number(document.getElementById("empleadoSueldo").value);
  const comision = Number(document.getElementById("empleadoComision").value);

  if (sueldo === 0 && comision === 0) {
    alert("Escribe el sueldo, la comisión o los dos");
    return;
  }

  const empleado = {
    nombre: document.getElementById("empleadoNombre").value.trim(),
    cargo: document.getElementById("empleadoCargo").value.trim(),
    sueldo: sueldo,
    comision: comision,
    activo: true
  };

  if (empleadoEditando === null) {
    empleados.push(empleado);
  } else {
    empleado.activo = empleados[empleadoEditando].activo;
        // Conserva lo que no está en este formulario: la ficha
    empleados[empleadoEditando] = Object.assign({}, empleados[empleadoEditando], empleado);
  }

  guardarEmpleados();
  mostrarEmpleados();
  salirDeEmpleado();
});

// Carga un empleado en el formulario para corregirlo
function corregirEmpleado(i) {
  const empleado = empleados[i];
  empleadoEditando = i;

  document.getElementById("empleadoNombre").value = empleado.nombre;
  document.getElementById("empleadoCargo").value = empleado.cargo;
  document.getElementById("empleadoSueldo").value = empleado.sueldo || "";
  document.getElementById("empleadoComision").value = empleado.comision || "";
  document.getElementById("tituloEmpleado").textContent = "Corregir a " + empleado.nombre;
  document.getElementById("guardarEmpleado").textContent = "Guardar cambios";
  document.getElementById("cancelarEmpleado").hidden = false;
}

// Deja el formulario listo para un empleado nuevo
function salirDeEmpleado() {
  empleadoEditando = null;
  formEmpleado.reset();
  document.getElementById("tituloEmpleado").textContent = "Nuevo empleado";
  document.getElementById("guardarEmpleado").textContent = "Agregar empleado";
  document.getElementById("cancelarEmpleado").hidden = true;
}

document.getElementById("cancelarEmpleado").addEventListener("click", salirDeEmpleado);

// No borramos empleados: así no se pierde su historial de pagos
function cambiarActivo(i) {
  empleados[i].activo = !empleados[i].activo;
  guardarEmpleados();
  mostrarEmpleados();
}
// ----- Técnicos de un trabajo -----

// Dibuja un ✓ por cada empleado activo que cobra comisión
function llenarTecnicos() {
  document.querySelectorAll(".lista-tecnicos").forEach(function (lista) {
    lista.innerHTML = "Técnicos: ";
    empleados.forEach(function (empleado, i) {
      if (!empleado.activo || empleado.comision === 0) {
        return;
      }
      const etiqueta = document.createElement("label");
      etiqueta.innerHTML = `<input type="checkbox" value="${i}"> ${empleado.nombre} `;
      lista.appendChild(etiqueta);
    });
  });
}

// Devuelve las posiciones de los técnicos marcados en una lista
function tecnicosElegidos(id) {
  const marcados = document.querySelectorAll("#" + id + " input:checked");
  return Array.from(marcados).map(function (casilla) {
    return Number(casilla.value);
  });
}

// Divide la mano de obra en partes iguales; cada uno cobra su % sobre su parte
function repartirComision(total, elegidos) {
  const parte = total / elegidos.length;
  return elegidos.map(function (i) {
    const empleado = empleados[i];
    return {
      empleado: i,
      nombre: empleado.nombre,
      comision: empleado.comision,
      monto: Number((parte * empleado.comision / 100).toFixed(2))
    };
  });
}

// Escribe los técnicos de un servicio: "Luis $20.00, Pedro $20.00"
function textoTecnicos(tecnicos) {
  if (!tecnicos || tecnicos.length === 0) {
    return "-";
  }
  return tecnicos.map(function (tecnico) {
    return tecnico.nombre + " " + textoMonto(tecnico.monto, "usd");
  }).join(", ");
}