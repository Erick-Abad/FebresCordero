let vistaActual = "semanal";

function mostrar(vista){
  vistaActual = vista;
  document.querySelectorAll(".planificacion").forEach(s => s.classList.add("d-none"));
  document.getElementById(vista).classList.remove("d-none");
  cargar();
}

function collectDataFor(vista){
  const data = { fields:{}, tables:{}, modules:[] };

  // Campos editables data-key SOLO dentro de la vista actual
  document.querySelectorAll(`#${vista} [data-key]`).forEach(el=>{
    data.fields[el.dataset.key] = el.innerHTML;
  });

  // Tablas
  document.querySelectorAll(`#${vista} table[data-table]`).forEach(tbl=>{
    const rows = [];
    tbl.querySelectorAll("tbody tr").forEach(tr=>{
      const row = [];
      tr.querySelectorAll("td").forEach(td => row.push(td.innerHTML));
      rows.push(row);
    });
    data.tables[tbl.dataset.table] = rows;
  });

  // Módulos (solo para semanal) si existen
  const modulesContainer = document.querySelector(`#${vista} #modulesSemanal`);
  if (modulesContainer){
    const modules = Array.from(modulesContainer.querySelectorAll("[data-module]")).map(mod=>{
      const obj = {};
      mod.querySelectorAll("[data-mkey]").forEach(el=>{
        obj[el.dataset.mkey] = el.innerHTML;
      });
      return obj;
    });
    data.modules = modules;
  }

  return data;
}

function applyDataTo(vista, data){
  if (!data) return;

  // Campos
  if (data.fields){
    document.querySelectorAll(`#${vista} [data-key]`).forEach(el=>{
      const key = el.dataset.key;
      if (data.fields[key] != null) el.innerHTML = data.fields[key];
    });
  }

  // Tablas
  if (data.tables){
    document.querySelectorAll(`#${vista} table[data-table]`).forEach(tbl=>{
      const key = tbl.dataset.table;
      if (!data.tables[key]) return;
      const tbody = tbl.querySelector("tbody");
      tbody.innerHTML = "";
      data.tables[key].forEach(row=>{
        const tr = document.createElement("tr");
        row.forEach(cell=>{
          const td = document.createElement("td");
          td.contentEditable = true;
          td.innerHTML = cell ?? "";
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    });
  }

  // Módulos
  const modulesContainer = document.querySelector(`#${vista} #modulesSemanal`);
  if (modulesContainer && Array.isArray(data.modules)){
    modulesContainer.innerHTML = "";
    data.modules.forEach(m => modulesContainer.appendChild(buildModule(m)));
  }
}

function storageKey(vista){
  return `planificacion_${vista}_v1`;
}

function guardar(){
  const data = collectDataFor(vistaActual);
  localStorage.setItem(storageKey(vistaActual), JSON.stringify(data));
  showSaved();
}

function cargar(){
  const raw = localStorage.getItem(storageKey(vistaActual));
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    applyDataTo(vistaActual, data);
  } catch(e){
    console.warn("Error cargando:", e);
  }
}

function resetear(){
  if(confirm("¿Eliminar lo guardado SOLO de esta vista?")){
    localStorage.removeItem(storageKey(vistaActual));
    location.reload();
  }
}

function showSaved(){
  const a = document.getElementById("alertGuardado");
  a.classList.remove("d-none");
  setTimeout(()=>a.classList.add("d-none"), 2000);
}

/* ====== Tablas: agregar/quitar filas ====== */
function addRow(tableKey){
  const tbl = document.querySelector(`#${vistaActual} table[data-table="${tableKey}"]`);
  if (!tbl) return;
  const cols = tbl.querySelectorAll("thead th").length;
  const tr = document.createElement("tr");
  for (let i=0;i<cols;i++){
    const td = document.createElement("td");
    td.contentEditable = true;
    td.innerHTML = "";
    tr.appendChild(td);
  }
  tbl.querySelector("tbody").appendChild(tr);
}

function removeLastRow(tableKey){
  const tbl = document.querySelector(`#${vistaActual} table[data-table="${tableKey}"]`);
  if (!tbl) return;
  const rows = tbl.querySelectorAll("tbody tr");
  if (rows.length <= 1) return;
  rows[rows.length - 1].remove();
}

window.addRow = addRow;
window.removeLastRow = removeLastRow;

/* ====== MÓDULOS (semanal) ====== */
function buildModule(values = {}){
  const wrap = document.createElement("div");
  wrap.className = "card p-3 mb-3 module";
  wrap.setAttribute("data-module","");

  wrap.innerHTML = `
    <div class="d-flex justify-content-between align-items-start gap-2">
      <div class="w-100">
        <div class="fw-bold" contenteditable="true" data-mkey="nombre">${values.nombre ?? "Nuevo módulo"}</div>
        <div class="small-help" contenteditable="true" data-mkey="ra">${values.ra ?? "RA: ..."}</div>
      </div>
      <div class="d-flex gap-2 no-print">
        <button class="btn btn-sm btn-outline-primary">Duplicar</button>
        <button class="btn btn-sm btn-outline-danger">Eliminar</button>
      </div>
    </div>
    <hr class="my-2">
    <div class="row g-3">
      <div class="col-md-4">
        <div class="fw-semibold">Contenidos</div>
        <div class="editor" contenteditable="true" data-mkey="contenidos">${values.contenidos ?? "• ..."}</div>
      </div>
      <div class="col-md-4">
        <div class="fw-semibold">Actividades</div>
        <div class="editor" contenteditable="true" data-mkey="actividades">${values.actividades ?? "• ..."}</div>
      </div>
      <div class="col-md-4">
        <div class="fw-semibold">Evidencias</div>
        <div class="editor" contenteditable="true" data-mkey="evidencias">${values.evidencias ?? "• ..."}</div>
      </div>
    </div>
  `;

  const btns = wrap.querySelectorAll("button");
  const btnDup = btns[0];
  const btnDel = btns[1];

  btnDup.onclick = () => {
    const data = {};
    wrap.querySelectorAll("[data-mkey]").forEach(el => data[el.dataset.mkey] = el.innerHTML);
    wrap.parentElement.insertBefore(buildModule(data), wrap.nextSibling);
  };

  btnDel.onclick = () => wrap.remove();

  return wrap;
}

function addModule(containerId){
  const container = document.getElementById(containerId);
  if (!container) return;
  container.appendChild(buildModule({
    nombre: "Nuevo módulo",
    ra: "RA: ...",
    contenidos: "• ...",
    actividades: "• ...",
    evidencias: "• ..."
  }));
}

window.addModule = addModule;
window.duplicateModule = (btn) => btn.closest("[data-module]").querySelector("button").click(); // no usado
window.deleteModule = (btn) => btn.closest("[data-module]").remove();

/* ====== Exportar / Importar JSON (vista actual) ====== */
function exportarJSON(){
  const data = collectDataFor(vistaActual);
  const json = JSON.stringify({ vista: vistaActual, data }, null, 2);

  const blob = new Blob([json], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `planificacion_${vistaActual}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

window.exportarJSON = exportarJSON;

// Importar archivo
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("importFile");
  if (input){
    input.addEventListener("change", (e)=>{
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(reader.result);
          const vista = obj.vista || vistaActual;
          if (obj.data){
            // aplicar en la vista correspondiente
            mostrar(vista);
            applyDataTo(vista, obj.data);
            localStorage.setItem(storageKey(vista), JSON.stringify(obj.data));
            showSaved();
          }
        } catch(err){
          alert("JSON inválido.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }
});

/* Init */
mostrar("semanal");
