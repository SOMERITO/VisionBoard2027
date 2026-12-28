(() => {
"use strict";

const APP_VERSION = "2.0.0";
const DB_NAME = "VisionBoard2027";
const DB_STORE = "workspace";
const STORAGE_KEY = "visionboard2027_backup_v1";
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
const clone = value => JSON.parse(JSON.stringify(value));
const escapeHTML = value => String(value == null ? "" : value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const today = () => { const d = new Date(); return localISO(d); };
const localISO = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
const parseISO = value => { const parts = String(value || "").split("-").map(Number); return new Date(parts[0] || 2027, (parts[1] || 1)-1, parts[2] || 1); };
const money = value => new Intl.NumberFormat("es-PE",{style:"currency",currency:"PEN",maximumFractionDigits:2}).format(Number(value)||0);
const dateText = value => value ? new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",year:"numeric"}).format(parseISO(value)) : "Sin fecha";
const monthText = value => { const d = parseISO(value + "-01"); return new Intl.DateTimeFormat("es-PE",{month:"long",year:"numeric"}).format(d); };
const clamp = (n,min,max) => Math.max(min,Math.min(max,Number(n)||0));
const sum = (items, fn) => items.reduce((total,item)=>total+fn(item),0);

const DEFAULT_STATE = {
  version: APP_VERSION,
  profile: { name: "Mi espacio", year: 2027 },
  vision: { description:"", word:"", oneThing:"", lessons:"", standards:"", nonNegotiables:"", images:[] },
  idealDay: { wake:"06:30", morning:"", work:"", afternoon:"", evening:"", notes:"" },
  career: { goal:"", why:"", today:"", target:"", tenYear:"", quarters:{Q1:"",Q2:"",Q3:"",Q4:""} },
  finances: { goal:"", why:"", moneyFloor:"", enough:"", target:12000, entries:[], debts:[] },
  goals: [],
  tasks: [],
  habits: [],
  habitLogs: {},
  reviews: [],
  commitment: "",
  extensions: {},
  ui: { page:"inicio", habitMonth:"2027-01", weekOffset:0, sidebarCollapsed:false }
};

let state = clone(DEFAULT_STATE);
let db = null;
let persistenceMode = "local";
let saveTimer = null;
let saving = false;
let lastRenderedPage = null;

const NAV = [
  {group:"TU DIRECCIÓN",items:[
    {id:"inicio",label:"Resumen",icon:"grid"},
    {id:"vision",label:"Mi visión",icon:"sun"},
    {id:"ideal",label:"Mi día ideal",icon:"clock"},
  ]},
  {group:"TU PLAN",items:[
    {id:"career",label:"Carrera y proyectos",icon:"briefcase"},
    {id:"finances",label:"Finanzas",icon:"wallet"},
    {id:"goals",label:"Objetivos anuales",icon:"target"},
    {id:"weekly",label:"Planificador semanal",icon:"calendar"},
  ]},
  {group:"TU CONSTANCIA",items:[
    {id:"habits",label:"Seguimiento de hábitos",icon:"check"},
    {id:"reviews",label:"Revisión mensual",icon:"book"},
    {id:"commitment",label:"Mi compromiso",icon:"feather"},
  ]}
];
const ALL_NAV = NAV.flatMap(group=>group.items);
const PAGE_INFO = {
  inicio:["TU ESPACIO PERSONAL","Tu 2027, con intención.","Un lugar para convertir lo que imaginas en decisiones y acciones concretas."],
  vision:["01 · DIRECCIÓN","La vida que quieres construir.","Define tu visión, tus estándares y aquello que no estás dispuesto a negociar."],
  ideal:["02 · RITMO DE VIDA","Un martes cualquiera.","Diseña un día cotidiano que se parezca a la vida que quieres vivir."],
  career:["03 · DESARROLLO","Carrera y proyectos.","Dale dirección a tu crecimiento profesional y divide tus avances por trimestre."],
  finances:["04 · TRANQUILIDAD","Tus finanzas, con claridad.","Registra movimientos, observa tu ahorro y mantén visibles tus compromisos."],
  goals:["05 · RESULTADOS","Objetivos anuales.","Convierte tus grandes objetivos en hitos medibles y revisables."],
  weekly:["06 · EJECUCIÓN","Una semana a la vez.","Organiza tus prioridades y lleva tus objetivos a tu calendario real."],
  habits:["07 · CONSTANCIA","Los hábitos que te construyen.","Registra tus pequeños compromisos y observa tu constancia."],
  reviews:["08 · APRENDIZAJE","Cierra el mes con intención.","Reconoce tus avances, identifica lo que aprendiste y ajusta el rumbo."],
  commitment:["09 · PROMESA PERSONAL","Ya lo decidiste.","Deja por escrito el compromiso al que volverás cuando la motivación baje."]
};

const ICONS = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h.01M3 5l14-2"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h2m3 0h2m-7 3h2"/>',
  check:'<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/>',
  book:'<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 4.5v15A2.5 2.5 0 0 1 6.5 17H20"/>',
  feather:'<path d="M20.5 3.5c-4-2-11 1-14 6-2 3-2 7-1 10 3 1 7 1 10-1 5-3 8-10 6-14Z"/><path d="M4 20c4-5 7-8 13-12M9 15l-1-4m5 0 3 1"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-6 5-5 5 5m-5-5v12"/>',
  checkmark:'<path d="m5 12 4 4L19 6"/>',
  shuffle:'<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h2.5a5 5 0 0 0 4-2l7-8a5 5 0 0 1 4-2H22"/><path d="M2 6h2.5a5 5 0 0 1 4 2l7 8a5 5 0 0 0 4 2H22"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
  trend:'<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  edit:'<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  trash:'<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V4h6v2m-5 4v7m4-7v7"/>',
  chevronLeft:'<path d="m15 18-6-6 6-6"/>',
  chevronRight:'<path d="m9 18 6-6-6-6"/>',
  printer:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8L6.9 13l1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 .9Z"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||ICONS.grid)+'</svg>';}
function toast(message, error=false){const node=document.createElement("div");node.className="toast"+(error?" error":"");node.textContent=message;$("#toast-region").appendChild(node);setTimeout(()=>node.remove(),3300);}
function setSaveState(label){const el=$(".save-state span");if(el)el.textContent=label;}
function normalize(data){
  const merged=Object.assign(clone(DEFAULT_STATE),data||{});
  merged.profile=Object.assign(clone(DEFAULT_STATE.profile),merged.profile||{});
  merged.vision=Object.assign(clone(DEFAULT_STATE.vision),merged.vision||{});
  merged.idealDay=Object.assign(clone(DEFAULT_STATE.idealDay),merged.idealDay||{});
  merged.career=Object.assign(clone(DEFAULT_STATE.career),merged.career||{});
  merged.career.quarters=Object.assign({},DEFAULT_STATE.career.quarters,merged.career.quarters||{});
  merged.finances=Object.assign(clone(DEFAULT_STATE.finances),merged.finances||{});
  merged.extensions=Object.assign({},merged.extensions||{});
  merged.ui=Object.assign(clone(DEFAULT_STATE.ui),merged.ui||{});
  ["goals","tasks","habits","reviews"].forEach(key=>{if(!Array.isArray(merged[key]))merged[key]=[];});
  if(!merged.habitLogs||typeof merged.habitLogs!=="object")merged.habitLogs={};
  if(!Array.isArray(merged.vision.images))merged.vision.images=[];
  if(!Array.isArray(merged.finances.entries))merged.finances.entries=[];
  if(!Array.isArray(merged.finances.debts))merged.finances.debts=[];
  return merged;
}

/* Local-first storage: IndexedDB is primary; localStorage is a small recovery mirror. */
const LocalFirstStore={
  async init(){
    if(!("indexedDB" in window)){persistenceMode="localStorage";return;}
    try{
      db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open(DB_NAME,1);
        request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(DB_STORE))request.result.createObjectStore(DB_STORE);};
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
      persistenceMode="indexedDB";
    }catch(error){console.warn("IndexedDB no disponible:",error);persistenceMode="localStorage";}
  },
  async load(){
    if(db){
      try{
        const result=await new Promise((resolve,reject)=>{
          const tx=db.transaction(DB_STORE,"readonly");
          const request=tx.objectStore(DB_STORE).get("main");
          request.onsuccess=()=>resolve(request.result||null);
          request.onerror=()=>reject(request.error);
        });
        if(result)return normalize(result);
      }catch(error){console.warn("No se pudo leer IndexedDB:",error);}
    }
    try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)return normalize(JSON.parse(raw));}catch(error){console.warn("No se pudo leer el respaldo local:",error);}
    return clone(DEFAULT_STATE);
  },
  async save(data){
    let saved=false;
    if(db){
      try{
        await new Promise((resolve,reject)=>{
          const tx=db.transaction(DB_STORE,"readwrite");
          tx.objectStore(DB_STORE).put(data,"main");
          tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
        });
        saved=true;
      }catch(error){console.warn("IndexedDB no pudo guardar:",error);}
    }
    try{
      const serialized=JSON.stringify(data);
      if(serialized.length<3500000)localStorage.setItem(STORAGE_KEY,serialized);
      saved=true;
    }catch(error){console.warn("El respaldo secundario no se pudo actualizar:",error);}
    return saved;
  },
  getMode(){return persistenceMode;}
};

function queueSave(){
  setSaveState("Guardando...");
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async()=>{
    saving=true;
    const ok=await LocalFirstStore.save(state);
    saving=false;
    setSaveState(ok?"Guardado en este dispositivo":"No se pudo guardar");
  },220);
}
function pageTitle(id){const info=PAGE_INFO[id]||(window.VisionBoardExtensions&&window.VisionBoardExtensions.pageInfo&&window.VisionBoardExtensions.pageInfo[id])||PAGE_INFO.inicio;return '<div class="page-head"><div><div class="eyebrow">'+info[0]+'</div><h1 class="page-title">'+info[1]+'</h1><p class="page-description">'+info[2]+'</p></div><div class="date-label">'+new Intl.DateTimeFormat("es-PE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date())+'</div></div>';}
function navButton(item,active){return '<button class="nav-item '+(active?"active":"")+'" data-page="'+item.id+'" title="'+escapeHTML(item.label)+'" aria-label="'+escapeHTML(item.label)+'">'+icon(item.icon)+'<span>'+item.label+'</span></button>';}
function renderShell(){
  const pageChanged=lastRenderedPage!==state.ui.page;
  lastRenderedPage=state.ui.page;
  const savedSidebarScroll=$(".sidebar")?$(".sidebar").scrollTop:0;
  const extensionNav=window.VisionBoardExtensions&&window.VisionBoardExtensions.navItems?window.VisionBoardExtensions.navItems:[];
  const side= NAV.map(group=>'<div class="nav-label">'+group.group+'</div><div class="nav-list">'+group.items.map(item=>navButton(item,state.ui.page===item.id)).join("")+'</div>').join("")+
    (extensionNav.length?'<div class="nav-label">TU VIDA EN EQUILIBRIO</div><div class="nav-list">'+extensionNav.map(item=>navButton(item,state.ui.page===item.id)).join("")+'</div>':"");
  const mobileItems=ALL_NAV.concat(extensionNav);
  const active=mobileItems.find(item=>item.id===state.ui.page)||(state.ui.page==="more"?{label:"Más módulos"}:ALL_NAV[0]);
  const initial=(state.profile.name||"M").trim().charAt(0).toUpperCase()||"M";
  $("#app").innerHTML=
  '<div class="app-shell '+(state.ui.sidebarCollapsed?"sidebar-collapsed":"sidebar-expanded")+'">'+
    '<aside class="sidebar">'+
      '<div class="brand"><button class="brand-toggle" data-action="toggle-sidebar" title="'+(state.ui.sidebarCollapsed?"Desplegar":"Plegar")+' barra lateral" aria-label="'+(state.ui.sidebarCollapsed?"Desplegar":"Plegar")+' barra lateral" aria-expanded="'+(!state.ui.sidebarCollapsed)+'"><span class="brand-mark" aria-hidden="true">V</span><span class="brand-copy"><span class="brand-name">Vision Board</span><span class="brand-sub">DOS MIL VEINTISIETE</span></span><span class="brand-toggle-icon" aria-hidden="true">'+icon(state.ui.sidebarCollapsed?"chevronRight":"chevronLeft")+'</span></button></div>'+
      side+
      '<div class="sidebar-spacer"></div>'+
      '<div class="sidebar-note"><strong>Un año con intención.</strong>Pequeños pasos. Decisiones claras. Progreso real.</div>'+
      '<div class="sidebar-footer"><div class="avatar">'+escapeHTML(initial)+'</div><div class="user-meta"><strong>'+escapeHTML(state.profile.name||"Mi espacio")+'</strong><span>Mi plan personal · 2027</span></div></div>'+
    '</aside>'+
    '<main class="main">'+
      '<header class="topbar"><div class="mobile-brand"><b>V</b> Vision Board 2027</div><div class="crumb">MI ESPACIO <span class="muted">/</span> <strong>'+active.label.toUpperCase()+'</strong></div>'+
      '<div class="top-actions"><div class="save-state"><i class="save-dot"></i><span>Guardado en este dispositivo</span></div>'+
      '<button class="icon-btn" data-action="profile" title="Personalizar perfil">'+icon("settings")+'</button>'+
      '<button class="icon-btn" data-action="export" title="Exportar respaldo">'+icon("download")+'</button>'+'<button class="icon-btn" data-action="import" title="Importar respaldo">'+icon("upload")+'</button>'+
      '<button class="icon-btn" data-action="print" title="Imprimir">'+icon("printer")+'</button></div></header>'+
      '<section class="content'+(pageChanged?" page-enter":"")+'">'+renderPage()+'</section>'+
    '</main>'+
    '<nav class="mobile-bottom">'+
      ["inicio","vision","goals","weekly","more"].map(id=>{const item=mobileItems.find(x=>x.id===id)||{id,label:"Más",icon:"grid"};return '<button data-page="'+item.id+'" class="'+(state.ui.page===item.id?"active":"")+'">'+icon(item.icon)+'<span>'+item.label+'</span></button>';}).join("")+
    '</nav>'+
  '</div>';
  const newSidebar=$(".sidebar");if(newSidebar)newSidebar.scrollTop=savedSidebarScroll;
  if(state.ui.page==="vision"||document.querySelector(".vision-board-fullscreen"))requestAnimationFrame(reflowVisionBoards);
}
function renderPage(){
  const renderers={inicio:renderDashboard,vision:renderVision,ideal:renderIdealDay,career:renderCareer,finances:renderFinances,goals:renderGoals,weekly:renderWeekly,habits:renderHabits,reviews:renderReviews,commitment:renderCommitment};
  const extensionRenderer=window.VisionBoardExtensions&&window.VisionBoardExtensions.renderers&&window.VisionBoardExtensions.renderers[state.ui.page];
  return extensionRenderer?extensionRenderer():(renderers[state.ui.page]||renderDashboard)();
}
function cardTitle(title,kicker,action){return '<div class="card-title-row"><div><div class="card-kicker">'+(kicker||"")+'</div><h2 class="card-title">'+title+'</h2></div>'+(action||"")+'</div>';}
function progressBar(value,gold=false){return '<div class="progress '+(gold?"gold":"")+'"><span style="width:'+clamp(value,0,100)+'%"></span></div>';}
function emptyState(title,copy,action,label){return '<div class="empty"><strong>'+title+'</strong>'+copy+(action?'<div class="mt-12"><button class="btn btn-secondary btn-small" data-action="'+action+'">'+label+'</button></div>':"")+'</div>';}
function averageGoalProgress(){return state.goals.length?Math.round(sum(state.goals,g=>Number(g.progress)||0)/state.goals.length):0;}
function financeTotals(){
  const entries=state.finances.entries||[];
  return {
    income:sum(entries.filter(e=>e.type==="income"),e=>Number(e.amount)||0),
    expenses:sum(entries.filter(e=>e.type==="expense"),e=>Number(e.amount)||0),
    savings:sum(entries.filter(e=>e.type==="saving"),e=>Number(e.amount)||0),
    debt:sum(state.finances.debts||[],d=>Number(d.amount)||0)
  };
}
function weekDates(offset){
  const current=new Date();const day=(current.getDay()+6)%7;
  const start=new Date(current.getFullYear(),current.getMonth(),current.getDate()-day+offset*7);
  return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
}
function renderDashboard(){
  const pct=averageGoalProgress(),done=state.goals.filter(g=>Number(g.progress)>=100).length;
  const totals=financeTotals(),tasks=state.tasks.filter(t=>!t.done).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,4);
  const todayDone=state.habits.filter(h=>(state.habitLogs[today()]||[]).includes(h.id)).length;
  const habitPct=state.habits.length?Math.round(todayDone/state.habits.length*100):0;
  const greeting=state.profile.name&&state.profile.name!=="Mi espacio"?", "+escapeHTML(state.profile.name):"";
  const goalsHTML=state.goals.length?'<div class="goal-list">'+state.goals.slice(0,4).map(g=>'<div class="goal-row"><div><div class="goal-name">'+escapeHTML(g.title)+'</div><div class="goal-meta">'+escapeHTML(g.area||"Personal")+' · '+escapeHTML(g.quarter||"Sin trimestre")+'</div></div><div class="goal-progress"><div class="progress-label"><span>Avance</span><strong>'+clamp(g.progress,0,100)+'%</strong></div>'+progressBar(g.progress)+'</div></div>').join("")+'</div>':emptyState("Tu primera meta empieza aquí","Crea un objetivo que quieras alcanzar durante 2027.","new-goal","Crear objetivo");
  const taskHTML=tasks.length?'<div class="task-list">'+tasks.map(t=>'<div class="task-item"><button class="task-check" data-toggle-task="'+t.id+'" aria-label="Completar tarea"></button><div class="task-text">'+escapeHTML(t.title)+'<div class="task-date">'+dateText(t.date)+'</div></div></div>').join("")+'</div>':emptyState("Tu agenda está despejada","Añade una acción pequeña que te acerque a una meta.","new-task","Añadir tarea");
  const ringStyle="--p:"+pct+"%";
  return pageTitle("inicio")+
  '<div class="hero-card"><div class="hero-copy"><div class="hero-kicker">TU PLAN · TU PROCESO · TU AÑO</div><h2 class="hero-title">No se trata de empezar de nuevo. Se trata de avanzar con intención.</h2><p>Diseña tu dirección, cuida tus hábitos y convierte cada semana en una oportunidad para acercarte a la vida que quieres.</p><button class="btn hero-cta" data-page="vision">Revisar mi visión '+icon("arrow")+'</button></div><div class="hero-progress"><div class="ring" style="'+ringStyle+'"><span class="ring-value">'+pct+'%</span></div><div class="ring-caption">PROGRESO DE OBJETIVOS</div></div></div>'+
  '<div class="grid grid-4 section-space">'+
    metricCard("Objetivos alcanzados",done+" / "+state.goals.length,"metas completadas","target")+
    metricCard("Progreso promedio",pct+"%","avance de tus objetivos","trend")+
    metricCard("Ahorro registrado",money(totals.savings),"de "+money(state.finances.target||0),"wallet")+
    metricCard("Hábitos de hoy",todayDone+" / "+state.habits.length,habitPct+"% de cumplimiento","check")+
  '</div>'+
  '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Objetivos prioritarios","LO QUE ESTÁS CONSTRUYENDO",'<button class="link-btn" data-page="goals">Ver todos →</button>')+goalsHTML+'</div><div class="card">'+cardTitle("Próximas acciones","TU SIGUIENTE PASO",'<button class="link-btn" data-page="weekly">Ver semana →</button>')+taskHTML+'</div></div>'+
  '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Tu año, por etapas","PLANIFICACIÓN TRIMESTRAL")+'<div class="quarter-grid">'+["Q1","Q2","Q3","Q4"].map((q,i)=>'<div class="quarter-box"><strong>'+q+'</strong><span>'+["Ene – Mar","Abr – Jun","Jul – Sep","Oct – Dic"][i]+'</span><div class="small muted mt-12">'+state.goals.filter(g=>g.quarter===q).length+' objetivos</div></div>').join("")+'</div></div><div class="card">'+cardTitle("Tu punto de partida","RECUERDA TU PORQUÉ")+'<p class="serif" style="font-size:20px;line-height:1.5;margin:0">'+(state.vision.oneThing?escapeHTML(state.vision.oneThing):"«La claridad llega cuando decides qué merece tu energía.»")+'</p><p class="form-note mt-12">'+(state.vision.word?"Tu palabra para 2027: "+escapeHTML(state.vision.word):"Completa tu visión para darle sentido a tus objetivos.")+'</p></div></div>'+
  '<div class="section-space inline-actions"><button class="btn btn-secondary btn-small" data-action="new-goal">'+icon("plus")+' Nuevo objetivo</button><button class="btn btn-secondary btn-small" data-action="new-task">'+icon("plus")+' Nueva tarea</button><button class="btn btn-secondary btn-small" data-action="new-habit">'+icon("plus")+' Nuevo hábito</button></div>';
}
function metricCard(label,value,foot,ico){return '<div class="card metric-card"><div class="metric-top"><span>'+label+'</span><i class="metric-icon">'+icon(ico)+'</i></div><div class="metric-value">'+value+'</div><div class="metric-foot">'+foot+'</div></div>';}
function field(label,name,value,options={}){
  const type=options.type||"text",placeholder=options.placeholder||"",full=options.full?" full":"",help=options.help?'<small>'+options.help+'</small>':"";
  if(type==="textarea")return '<div class="field'+full+'"><label for="'+name+'">'+label+'</label><textarea id="'+name+'" name="'+name+'" placeholder="'+escapeHTML(placeholder)+'" '+(options.required?"required":"")+'>'+escapeHTML(value||"")+'</textarea>'+help+'</div>';
  if(type==="select")return '<div class="field'+full+'"><label for="'+name+'">'+label+'</label><select id="'+name+'" name="'+name+'" '+(options.required?"required":"")+'>'+(options.options||[]).map(o=>'<option value="'+escapeHTML(o.value)+'" '+(String(value)===String(o.value)?"selected":"")+'>'+escapeHTML(o.label)+'</option>').join("")+'</select>'+help+'</div>';
  return '<div class="field'+full+'"><label for="'+name+'">'+label+'</label><input id="'+name+'" name="'+name+'" type="'+type+'" value="'+escapeHTML(value==null?"":value)+'" placeholder="'+escapeHTML(placeholder)+'" '+(options.min!=null?'min="'+options.min+'"':"")+' '+(options.max!=null?'max="'+options.max+'"':"")+' '+(options.step?'step="'+options.step+'"':"")+' '+(options.required?"required":"")+'>'+help+'</div>';
}
function formActions(label){return '<div class="field-actions"><button type="submit" class="btn">'+label+'</button></div>';}
function reflowVisionBoards(){
  const grids=Array.from(document.querySelectorAll(".vision-board-grid"));
  grids.forEach(grid=>{
    const cards=Array.from(grid.querySelectorAll(".collage-item"));
    if(!cards.length)return;
    const gridStyle=getComputedStyle(grid);
    const horizontalPadding=(parseFloat(gridStyle.paddingLeft)||0)+(parseFloat(gridStyle.paddingRight)||0);
    const usableWidth=Math.max(1,grid.clientWidth-horizontalPadding);
    const trackWidth=usableWidth/22;

    const aspectRatio=card=>{
      const photo=card.querySelector(".vision-image-open img");
      if(photo&&photo.naturalWidth>0&&photo.naturalHeight>0)return photo.naturalWidth/photo.naturalHeight;
      if(card.classList.contains("vision-quote")){
        const length=card.querySelector("p")?.textContent?.length||0;
        return Math.max(.72,Math.min(1.08,1.02-length/260));
      }
      const storedWidth=Number(card.dataset.imageWidth)||0;
      const storedHeight=Number(card.dataset.imageHeight)||0;
      return storedWidth>0&&storedHeight>0?storedWidth/storedHeight:1;
    };

    const placeColumns=(columns,starts,span,rowHeight,overlapRows,prefix)=>{
      const nextRows=Array(columns).fill(0);
      const initialOffsets=columns===3?[1,3,2]:[1,3];
      cards.forEach((card,index)=>{
        const column=index%columns;
        const ratio=Math.max(.25,aspectRatio(card));
        const tileWidth=trackWidth*span;
        const rows=Math.max(12,Math.ceil(tileWidth/(ratio*rowHeight)));
        const top=nextRows[column]===0?initialOffsets[column]:Math.max(1,nextRows[column]-overlapRows);
        card.style.setProperty("--"+prefix+"-col",starts[column]);
        card.style.setProperty("--"+prefix+"-row",top);
        card.style.setProperty("--"+prefix+"-span",span);
        card.style.setProperty("--"+prefix+"-rowspan",rows);
        card.style.setProperty("--board-order",index);
        nextRows[column]=top+rows;
      });
    };

    placeColumns(3,[1,8,15],8,12,4,"board");
    placeColumns(2,[1,11],12,10,4,"mobile");
  });
}
function rememberVisionImageDimensions(image){
  if(!image||!image.naturalWidth||!image.naturalHeight)return;
  const card=image.closest(".vision-tile");
  const control=image.closest(".vision-image-open");
  const id=card?.dataset.boardItem||control?.dataset.imageId||control?.dataset.id||"";
  const item=(state.vision.images||[]).find(photo=>photo.id===id);
  if(item&&(Number(item.width)!==image.naturalWidth||Number(item.height)!==image.naturalHeight)){
    item.width=image.naturalWidth;
    item.height=image.naturalHeight;
    queueSave();
  }
  if(card){
    card.dataset.imageWidth=image.naturalWidth;
    card.dataset.imageHeight=image.naturalHeight;
  }
  reflowVisionBoards();
}
function renderVision(){
  const v=state.vision,images=v.images||[];
  const rotations=[-1.2,1.1,-.7,1.4,-1,.8];
  const photos=images.map((img,index)=>{
    const tilt=rotations[index%rotations.length];
    return '<article class="vision-tile collage-item" data-board-item="'+img.id+'" data-image-width="'+(img.width||"")+'" data-image-height="'+(img.height||"")+'" style="--board-order:'+index+';--board-tilt:'+tilt+'deg">'+
      '<button type="button" class="vision-image-open" data-action="preview-vision-image" data-image-id="'+img.id+'" aria-label="Ver fotografía completa"><img src="'+img.data+'" width="'+(img.width||"")+'" height="'+(img.height||"")+'" alt="Fotografía de mi visión"><span class="vision-image-hint">Ver fotografía completa</span></button>'+
      '<button class="photo-remove" data-remove-image="'+img.id+'" aria-label="Eliminar fotografía">×</button>'+
    '</article>';
  }).join("");
  const toolbar='<div class="vision-board-toolbar"><button class="btn btn-secondary btn-small" data-action="open-vision-board" '+(images.length?"":"disabled")+'>Ver vision board completo</button><label class="btn btn-small board-add-button">Adjuntar fotografías<input type="file" id="vision-image" accept="image/*" multiple></label></div>';
  return pageTitle("vision")+
  '<form class="card" data-form="vision"><div class="form-grid">'+
    field("Describe tu vida al 31 de diciembre de 2027","description",v.description,{type:"textarea",full:true,placeholder:"Escribe en presente cómo se ve, se siente y funciona tu vida ideal..."})+
    field("Mi palabra para el año","word",v.word,{placeholder:"Ej. Constancia, expansión, equilibrio..."})+
    field("La única cosa que facilita todo lo demás","oneThing",v.oneThing,{placeholder:"¿Qué cambio tendría mayor impacto?"})+
    field("Lo que aprendí en 2026","lessons",v.lessons,{type:"textarea",full:true,placeholder:"Aprendizajes que quiero llevar conmigo..."})+
    field("Mis nuevos estándares","standards",v.standards,{type:"textarea",placeholder:"Comportamientos y criterios que quiero mantener..."})+
    field("Mis no negociables","nonNegotiables",v.nonNegotiables,{type:"textarea",placeholder:"Lo que protegeré aunque tenga una agenda ocupada..."})+
  '</div>'+formActions("Guardar mi visión")+'</form>'+
  '<div class="card section-space vision-collection-card">'+
    cardTitle("Imágenes que representan tu visión","TU TABLERO VISUAL",toolbar)+
    '<p class="form-note">Tus fotografías se colocan como recortes superpuestos en un mismo tablero. Puedes tocar cualquiera para verla completa.</p>'+
    (images.length?'<div class="vision-board-grid mt-18" id="vision-board">'+photos+'</div>':'<div class="empty mt-18"><strong>Tu tablero todavía está vacío</strong>Añade fotografías para empezar a construir tu collage.</div>')+
  '</div>';
}
function openVisionBoardFullscreen(){
  const board=$("#vision-board");if(!board)return;
  const copy=board.cloneNode(true);copy.id="vision-board-full";
  copy.querySelectorAll(".photo-remove").forEach(button=>button.remove());
  const overlay=document.createElement("div");overlay.className="vision-board-fullscreen";
  overlay.innerHTML='<div class="vision-board-fullscreen-panel" role="dialog" aria-modal="true" aria-label="Vision board completo">'+
    '<header class="vision-board-fullscreen-header"><div><div class="eyebrow">TU TABLERO VISUAL · 2027</div><h2>La vida que quieres construir.</h2><p>'+state.vision.images.length+' fotografías</p></div><button class="vision-board-close" data-action="close-vision-board" aria-label="Cerrar vision board">×</button></header>'+
    '<div class="vision-board-fullscreen-body"></div></div>';
  overlay.querySelector(".vision-board-fullscreen-body").appendChild(copy);
  overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();});
  document.body.appendChild(overlay);overlay.querySelector(".vision-board-close")?.focus();
}
function showVisionPhoto(id){
  const item=(state.vision.images||[]).find(image=>image.id===id);if(!item)return;
  const overlay=document.createElement("div");overlay.className="vision-image-viewer";
  overlay.innerHTML='<button class="vision-image-close" data-action="close-vision-photo" aria-label="Cerrar fotografía">×</button><figure><img src="'+item.data+'" alt="Fotografía de mi visión"></figure>';
  overlay.addEventListener("click",event=>{if(!event.target.closest("img"))overlay.remove();});
  document.body.appendChild(overlay);overlay.querySelector(".vision-image-close")?.focus();
}
function renderIdealDay(){
  const d=state.idealDay;
  return pageTitle("ideal")+
  '<div class="card"><div class="card-title-row"><div><div class="card-kicker">TU RUTINA IDEAL</div><h2 class="card-title">Así se ve un día que te hace bien</h2></div><span class="pill gold">Un martes cualquiera</span></div>'+
  '<p class="form-note">No diseñes un día de vacaciones. Imagina un día normal, posible y sostenible. ¿Cómo quieres distribuir tu energía?</p>'+
  '<form class="mt-18" data-form="ideal"><div class="form-grid">'+
    field("¿A qué hora despiertas?","wake",d.wake,{type:"time"})+
    field("Mañana · cómo empiezas","morning",d.morning,{type:"textarea",placeholder:"Rutina, desayuno, movimiento, lectura..."})+
    field("Trabajo y propósito","work",d.work,{type:"textarea",placeholder:"En qué trabajas y cómo organizas tu jornada..."})+
    field("Tarde · energía y crecimiento","afternoon",d.afternoon,{type:"textarea",placeholder:"Estudio, proyectos, entrenamiento..."})+
    field("Noche · descanso y relaciones","evening",d.evening,{type:"textarea",placeholder:"Tiempo personal, familia, desconexión..."})+
    field("Detalles que hacen especial este día","notes",d.notes,{type:"textarea",full:true,placeholder:"¿Qué sensaciones, personas o pequeños rituales forman parte de tu día ideal?"})+
  '</div>'+formActions("Guardar mi día ideal")+'</form></div>';
}
function renderCareer(){
  const c=state.career;
  return pageTitle("career")+
  '<form class="card" data-form="career"><div class="form-grid">'+
    field("Mi gran objetivo profesional de 2027","goal",c.goal,{type:"textarea",full:true,placeholder:"¿Qué quiero conseguir en mi carrera o proyecto?"})+
    field("Por qué es importante para mí","why",c.why,{type:"textarea",full:true,placeholder:"¿Qué cambiaría en mi vida si lo consigo?"})+
    field("Mi situación actual","today",c.today,{type:"textarea",placeholder:"Punto de partida, experiencia, habilidades..."})+
    field("Mi situación deseada al cerrar 2027","target",c.target,{type:"textarea",placeholder:"Resultado concreto que quiero alcanzar..."})+
    field("Mi visión a 10 años","tenYear",c.tenYear,{type:"textarea",full:true,placeholder:"¿Qué quiero haber construido profesionalmente?"})+
  '</div><div class="divider"></div>'+cardTitle("Mi ruta por trimestres","DE LA INTENCIÓN A LA ACCIÓN")+
  '<div class="form-grid">'+["Q1","Q2","Q3","Q4"].map((q,i)=>field(q+" · "+["Enero a marzo","Abril a junio","Julio a septiembre","Octubre a diciembre"][i],"quarter-"+q,c.quarters[q],{type:"textarea",placeholder:"¿Qué resultado o hito quiero lograr?"})).join("")+'</div>'+formActions("Guardar mi plan profesional")+'</form>';
}
function renderFinances(){
  const f=state.finances,t=financeTotals(),net=t.income-t.expenses-t.savings,target=Number(f.target)||0,percent=target?clamp(t.savings/target*100,0,100):0;
  const entries=[...f.entries].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const debtRows=f.debts.length?'<div class="goal-list">'+f.debts.map(d=>'<div class="goal-row"><div><div class="goal-name">'+escapeHTML(d.name)+'</div><div class="goal-meta">'+escapeHTML(d.note||"Compromiso financiero")+'</div></div><div class="inline-actions"><strong>'+money(d.amount)+'</strong><button class="delete-btn" data-delete-debt="'+d.id+'">Eliminar</button></div></div>').join("")+'</div>':emptyState("Sin deudas registradas","Puedes añadir compromisos pendientes para tener una visión completa.");
  const rows=entries.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Movimiento</th><th>Tipo</th><th>Fecha</th><th>Importe</th><th></th></tr></thead><tbody>'+entries.map(e=>'<tr><td>'+escapeHTML(e.description)+'</td><td>'+({income:"Ingreso",expense:"Gasto",saving:"Ahorro"}[e.type]||e.type)+'</td><td>'+dateText(e.date)+'</td><td class="'+(e.type==="income"?"amount-positive":e.type==="expense"?"amount-negative":"")+'">'+(e.type==="expense"?"− ":"")+money(e.amount)+'</td><td><button class="delete-btn" data-delete-entry="'+e.id+'">Eliminar</button></td></tr>').join("")+'</tbody></table></div>':emptyState("Todavía no hay movimientos","Registra tu primer ingreso, gasto o ahorro.","new-entry","Registrar movimiento");
  return pageTitle("finances")+
  '<div class="grid grid-4">'+metricCard("Ingresos",money(t.income),"movimientos registrados","trend")+metricCard("Gastos",money(t.expenses),"gasto acumulado","wallet")+metricCard("Ahorro",money(t.savings),"de "+money(target),"target")+metricCard("Deudas",money(t.debt),"compromisos pendientes","book")+'</div>'+
  '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Mi objetivo financiero","META DE AHORRO")+'<div class="metric-value">'+money(t.savings)+'</div><div class="progress-label mt-18"><span>Progreso de ahorro</span><strong>'+Math.round(percent)+'%</strong></div>'+progressBar(percent,true)+'<p class="form-note mt-12">'+(target?("Te faltan "+money(Math.max(0,target-t.savings))+" para llegar a tu meta."):"Define un objetivo de ahorro para medir tu avance.")+'</p></div>'+
  '<div class="card">'+cardTitle("Balance registrado","INGRESOS − GASTOS − AHORRO")+'<div class="metric-value">'+money(net)+'</div><p class="form-note">Es un cálculo con los movimientos que ingreses aquí; no representa el saldo de una cuenta bancaria.</p><button class="btn btn-secondary btn-small mt-12" data-action="new-entry">'+icon("plus")+' Registrar movimiento</button></div></div>'+
  '<div class="card section-space"><div class="card-title-row"><div><div class="card-kicker">TU NORTE FINANCIERO</div><h2 class="card-title">Define qué significa estar bien</h2></div></div><form data-form="finance-settings"><div class="form-grid">'+
    field("Mi objetivo financiero para 2027","goal",f.goal,{type:"textarea",full:true,placeholder:"Ej. Crear un fondo de emergencia y ahorrar..."})+
    field("Por qué importa","why",f.why,{type:"textarea",full:true,placeholder:"¿Qué tranquilidad o libertad me dará?"})+
    field("Mi mínimo financiero","moneyFloor",f.moneyFloor,{placeholder:"Ej. S/ 2,000 disponibles"})+
    field("¿Cómo se ve tener suficiente?","enough",f.enough,{placeholder:"Describe tu tranquilidad financiera"})+
    field("Objetivo de ahorro (S/)","target",f.target,{type:"number",min:"0",step:"0.01"})+
  '</div>'+formActions("Guardar objetivo financiero")+'</form></div>'+
  '<div class="card section-space"><div class="card-title-row"><div>'+cardTitle("Movimientos","INGRESOS, GASTOS Y AHORROS")+'</div><button class="btn btn-small" data-action="new-entry">'+icon("plus")+' Añadir</button></div>'+rows+'</div>'+
  '<div class="card section-space"><div class="card-title-row"><div>'+cardTitle("Deudas y compromisos","LO QUE QUIERES ORDENAR")+'</div><button class="btn btn-secondary btn-small" data-action="new-debt">'+icon("plus")+' Añadir deuda</button></div>'+debtRows+'</div>';
}
function renderGoals(){
  const list=state.goals.length?'<div class="grid grid-2">'+state.goals.map(g=>'<article class="card"><div class="card-title-row"><div><span class="pill '+(g.progress>=100?"":"gold")+'">'+escapeHTML(g.quarter||"Sin trimestre")+'</span><div class="goal-name mt-12">'+escapeHTML(g.title)+'</div><div class="goal-meta">'+escapeHTML(g.area||"Personal")+(g.dueDate?" · Fecha: "+dateText(g.dueDate):"")+'</div></div><button class="delete-btn" data-delete-goal="'+g.id+'">Eliminar</button></div>'+
      (g.description?'<p class="form-note">'+escapeHTML(g.description)+'</p>':"")+
      '<div class="progress-label mt-18"><span>Progreso</span><strong>'+clamp(g.progress,0,100)+'%</strong></div><div class="goal-control"><input type="range" min="0" max="100" step="5" value="'+clamp(g.progress,0,100)+'" data-goal-progress="'+g.id+'"><span class="small muted">'+(g.progress>=100?"Completado":"En proceso")+'</span></div>'+progressBar(g.progress)+'</article>').join("")+'</div>':emptyState("Una meta clara cambia tu dirección","Añade pocos objetivos importantes, con resultados que puedas comprobar.","new-goal","Crear mi primer objetivo");
  return pageTitle("goals")+
  '<div class="card"><div class="card-title-row"><div>'+cardTitle("Mis objetivos para 2027","RESULTADOS QUE QUIERO CONSEGUIR")+'</div><button class="btn" data-action="new-goal">'+icon("plus")+' Nuevo objetivo</button></div><div class="grid grid-4">'+metricCard("Objetivos",state.goals.length,"en tu plan","target")+metricCard("Completados",state.goals.filter(g=>g.progress>=100).length,"al 100%","check")+metricCard("En progreso",state.goals.filter(g=>g.progress>0&&g.progress<100).length,"con avance iniciado","trend")+metricCard("Avance promedio",averageGoalProgress()+"%","entre todos tus objetivos","grid")+'</div></div>'+
  '<div class="section-space">'+list+'</div>';
}
function renderWeekly(){
  const dates=weekDates(Number(state.ui.weekOffset)||0);
  const first=dates[0],last=dates[6];
  const label=new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short"}).format(first)+" — "+new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",year:"numeric"}).format(last);
  const columns=dates.map(d=>{
    const iso=localISO(d),tasks=state.tasks.filter(t=>t.date===iso).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
    const dayName=new Intl.DateTimeFormat("es-PE",{weekday:"short"}).format(d).toUpperCase();
    return '<div class="day-column"><h4>'+dayName+' · '+d.getDate()+'</h4>'+(tasks.length?tasks.map(t=>'<div class="day-task '+(t.done?"done":"")+'"><div class="inline-actions"><button class="task-check '+(t.done?"checked":"")+'" data-toggle-task="'+t.id+'">'+(t.done?icon("checkmark"):"")+'</button><span>'+escapeHTML(t.title)+'</span></div>'+(t.time?'<small>'+escapeHTML(t.time)+'</small>':"")+'<button class="delete-btn" data-delete-task="'+t.id+'">Eliminar</button></div>').join(""):'<div class="small muted">Sin tareas</div>')+'</div>';
  }).join("");
  const priorities=state.tasks.filter(t=>t.priority==="Alta"&&!t.done&&t.date>=localISO(first)&&t.date<=localISO(last));
  return pageTitle("weekly")+
  '<div class="card"><div class="card-title-row"><div><div class="card-kicker">TU SEMANA EN PERSPECTIVA</div><h2 class="card-title">'+label+'</h2></div><div class="inline-actions"><button class="icon-btn" data-week-shift="-1">'+icon("chevronLeft")+'</button><button class="icon-btn" data-week-shift="1">'+icon("chevronRight")+'</button><button class="btn btn-small" data-action="new-task">'+icon("plus")+' Nueva tarea</button></div></div>'+
  '<div class="day-plan">'+columns+'</div></div>'+
  '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Prioridades importantes","NO PIERDAS DE VISTA LO ESENCIAL")+(priorities.length?'<div class="task-list">'+priorities.map(t=>'<div class="task-item"><span class="pill gold">Alta</span><span class="task-text">'+escapeHTML(t.title)+'</span><span class="task-date">'+dateText(t.date)+'</span></div>').join("")+'</div>':emptyState("Sin prioridades urgentes","Marca una tarea como prioridad alta para destacarla."))+'</div><div class="card">'+cardTitle("Regla de la semana","ENFOQUE ANTES QUE CANTIDAD")+'<p class="serif" style="font-size:21px;line-height:1.5;margin:0">«No necesitas hacer todo. Necesitas hacer lo importante de forma constante.»</p><p class="form-note mt-12">Al cerrar la semana, revisa qué avanzó, qué se quedó pendiente y qué puedes ajustar.</p></div></div>';
}
function renderHabits(){
  const key=state.ui.habitMonth||"2027-01",parts=key.split("-").map(Number),year=parts[0],month=parts[1]-1,days=new Date(year,month+1,0).getDate();
  const start=new Date(year,month,1).getDay();
  const monthName=monthText(key);
  const habits=state.habits;
  const head=Array.from({length:days},(_,i)=>'<th>'+String(i+1).padStart(2,"0")+'</th>').join("");
  const body=habits.map(h=>'<tr><td><strong>'+escapeHTML(h.name)+'</strong><div class="small muted">'+escapeHTML(h.category||"Personal")+' · '+(h.targetDays||7)+' días/sem.</div><button class="delete-btn" data-delete-habit="'+h.id+'">Eliminar</button></td>'+Array.from({length:days},(_,i)=>{
    const date=year+"-"+String(month+1).padStart(2,"0")+"-"+String(i+1).padStart(2,"0"),active=(state.habitLogs[date]||[]).includes(h.id);
    return '<td><button class="habit-cell '+(active?"active":"")+'" data-habit-day="'+h.id+'" data-date="'+date+'" aria-label="'+escapeHTML(h.name)+" "+date+'">'+(active?icon("checkmark"):"")+'</button></td>';
  }).join("")+'</tr>').join("");
  const countToday=habits.filter(h=>(state.habitLogs[today()]||[]).includes(h.id)).length;
  const totalLogs=sum(Object.keys(state.habitLogs).filter(date=>date.startsWith(key)),date=>state.habitLogs[date].length);
  const maxLogs=habits.length*days,monthPct=maxLogs?Math.round(totalLogs/maxLogs*100):0;
  return pageTitle("habits")+
  '<div class="grid grid-3"><div class="card">'+metricCard("Hábitos activos",habits.length,"compromisos que estás cuidando","check")+'</div><div class="card">'+metricCard("Cumplidos hoy",countToday+" / "+habits.length,"marcas del día","target")+'</div><div class="card">'+metricCard("Constancia del mes",monthPct+"%","de las marcas posibles","trend")+'</div></div>'+
  '<div class="card section-space"><div class="card-title-row"><div><div class="card-kicker">REGISTRO DIARIO</div><h2 class="card-title">Un día a la vez</h2></div><div class="inline-actions"><div class="month-controls"><button data-month-shift="-1">'+icon("chevronLeft")+'</button><strong>'+monthName+'</strong><button data-month-shift="1">'+icon("chevronRight")+'</button></div><button class="btn btn-small" data-action="new-habit">'+icon("plus")+' Nuevo hábito</button></div></div>'+
  (habits.length?'<div class="habit-wrap"><table class="habit-table"><thead><tr><th>HÁBITO</th>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div><p class="form-note mt-12">Toca una casilla para marcar o desmarcar el día. El registro se guarda automáticamente.</p>':emptyState("Todavía no tienes hábitos","Empieza con uno pequeño y fácil de mantener.","new-habit","Crear primer hábito"))+'</div>';
}
function renderReviews(){
  const reviews=[...state.reviews].sort((a,b)=>String(b.month).localeCompare(String(a.month)));
  const list=reviews.length?'<div class="grid grid-2">'+reviews.map(r=>'<article class="review-card"><div class="card-title-row"><h3>'+escapeHTML(monthText(r.month))+'</h3><span class="review-score">'+(r.score||"—")+'/10</span></div><p><strong>Logros:</strong> '+escapeHTML(r.wins||"Sin registrar")+'</p><p><strong>Aprendizajes:</strong> '+escapeHTML(r.lessons||"Sin registrar")+'</p><p><strong>Voy a ajustar:</strong> '+escapeHTML(r.change||"Sin registrar")+'</p><button class="delete-btn" data-delete-review="'+r.id+'">Eliminar revisión</button></article>').join("")+'</div>':emptyState("Tu primera revisión está pendiente","Al terminar cada mes, dedica unos minutos a reconocer tus avances.","new-review","Crear revisión mensual");
  return pageTitle("reviews")+
  '<div class="card"><div class="card-title-row"><div>'+cardTitle("Revisar también es avanzar","CIERRE Y APRENDIZAJE")+'</div><button class="btn" data-action="new-review">'+icon("plus")+' Nueva revisión</button></div><p class="serif" style="font-size:23px;line-height:1.45;margin:0;max-width:720px">«No midas el mes solo por lo que lograste. Mídelo también por lo que aprendiste y por cómo elegiste continuar.»</p></div>'+
  '<div class="section-space">'+list+'</div>';
}
function renderCommitment(){
  const text=state.commitment||"Me comprometo a cuidar mis decisiones incluso en los días difíciles. No necesito hacerlo perfecto; necesito volver a lo importante, aprender de mis errores y seguir avanzando con paciencia y constancia.";
  return pageTitle("commitment")+
  '<div class="commitment-card"><div class="eyebrow">UNA PROMESA PARA LOS DÍAS DIFÍCILES</div><div class="commitment-quote">'+escapeHTML(text)+'</div><div class="commitment-caption">MI PALABRA · MI RESPONSABILIDAD · MI CAMINO</div></div>'+
  '<div class="card section-space"><div class="card-title-row"><div>'+cardTitle("Escribe tu compromiso","VUELVE AQUÍ CUANDO LO NECESITES")+'</div></div><form data-form="commitment">'+field("Mi promesa personal","commitment",state.commitment,{type:"textarea",full:true,placeholder:"Escribe una declaración que te recuerde por qué empezaste..."})+'<div class="field-actions"><button type="button" class="btn btn-secondary" data-action="print">Imprimir</button><button class="btn" type="submit">Guardar mi compromiso</button></div></form></div>';
}

function modal(title,content){
  const old=$(".modal-backdrop");if(old)old.remove();
  const node=document.createElement("div");node.className="modal-backdrop";node.innerHTML='<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>'+title+'</h2><button class="modal-close" data-action="close-modal" aria-label="Cerrar">×</button></div>'+content+'</section>';
  node.addEventListener("click",event=>{if(event.target===node)node.remove();});
  document.body.appendChild(node);
  const first=$("input,textarea,select,button",node);if(first)first.focus();
}
function openModal(type){
  if(type==="new-goal")modal("Nuevo objetivo",'<form data-form="goal"><div class="form-grid">'+field("¿Qué quieres conseguir?","title","",{full:true,required:true,placeholder:"Ej. Completar una certificación"})+
    field("Área","area","Personal",{type:"select",options:["Personal","Profesional","Finanzas","Formación","Bienestar","Familia","Bomberos","Proyecto"].map(x=>({value:x,label:x}))})+
    field("Trimestre","quarter","Q1",{type:"select",options:["Q1","Q2","Q3","Q4"].map(x=>({value:x,label:x}))})+
    field("Fecha objetivo","dueDate","2027-03-31",{type:"date"})+
    field("Progreso inicial (%)","progress",0,{type:"number",min:0,max:100})+
    field("Descripción o resultado esperado","description","",{type:"textarea",full:true})+
  '</div>'+formActions("Guardar objetivo")+'</form>');
  if(type==="new-task")modal("Nueva tarea",'<form data-form="task"><div class="form-grid">'+field("Tarea","title","",{full:true,required:true,placeholder:"¿Cuál es el siguiente paso concreto?"})+
    field("Fecha","date",today(),{type:"date",required:true})+field("Hora","time","",{type:"time"})+
    field("Prioridad","priority","Media",{type:"select",options:["Alta","Media","Baja"].map(x=>({value:x,label:x}))})+
    field("Relacionado con","goalId","",{type:"select",options:[{value:"",label:"Sin objetivo asociado"}].concat(state.goals.map(g=>({value:g.id,label:g.title})))})+
  '</div>'+formActions("Añadir a mi semana")+'</form>');
  if(type==="new-habit")modal("Nuevo hábito",'<form data-form="habit"><div class="form-grid">'+field("Nombre del hábito","name","",{full:true,required:true,placeholder:"Ej. Leer 20 minutos"})+
    field("Categoría","category","Personal",{type:"select",options:["Personal","Salud","Estudio","Finanzas","Trabajo","Familia","Desarrollo"].map(x=>({value:x,label:x}))})+
    field("Meta semanal (días)","targetDays",5,{type:"number",min:1,max:7})+
  '</div>'+formActions("Crear hábito")+'</form>');
  if(type==="new-entry")modal("Registrar movimiento",'<form data-form="entry"><div class="form-grid">'+field("Concepto","description","",{full:true,required:true,placeholder:"Ej. Sueldo, supermercado, ahorro..."})+
    field("Tipo","type","expense",{type:"select",options:[{value:"income",label:"Ingreso"},{value:"expense",label:"Gasto"},{value:"saving",label:"Ahorro"}]})+
    field("Importe (S/)","amount","",{type:"number",min:0,step:"0.01",required:true})+
    field("Fecha","date",today(),{type:"date",required:true})+
  '</div>'+formActions("Guardar movimiento")+'</form>');
  if(type==="new-debt")modal("Añadir deuda o compromiso",'<form data-form="debt"><div class="form-grid">'+field("Concepto","name","",{full:true,required:true,placeholder:"Ej. Tarjeta, préstamo..."})+field("Importe pendiente (S/)","amount","",{type:"number",min:0,step:"0.01",required:true})+field("Nota","note","",{full:true,placeholder:"Fecha, cuota o detalle opcional"})+'</div>'+formActions("Guardar deuda")+'</form>');
  if(type==="new-review")modal("Nueva revisión mensual",'<form data-form="review"><div class="form-grid">'+field("Mes revisado","month","2027-01",{type:"month",required:true})+
    field("¿Cómo calificas el mes? (1–10)","score",7,{type:"number",min:1,max:10})+
    field("Mis logros","wins","",{type:"textarea",full:true,placeholder:"¿Qué salió bien? ¿Qué conseguiste?"})+
    field("Mis aprendizajes","lessons","",{type:"textarea",full:true,placeholder:"¿Qué aprendiste sobre ti y tu proceso?"})+
    field("Qué voy a ajustar","change","",{type:"textarea",full:true,placeholder:"¿Qué harás distinto el próximo mes?"})+
  '</div>'+formActions("Guardar revisión")+'</form>');
  if(type==="profile")modal("Personaliza tu espacio",'<form data-form="profile"><div class="form-grid">'+field("Nombre o cómo quieres que te llame","name",state.profile.name,{full:true,required:true})+field("Año de planificación","year",2027,{type:"number",min:2027,max:2035})+'</div>'+formActions("Guardar perfil")+'</form>');
}

async function handleSubmit(form){
  const data=Object.fromEntries(new FormData(form).entries());
  switch(form.dataset.form){
    case "vision":
      ["description","word","oneThing","lessons","standards","nonNegotiables"].forEach(k=>state.vision[k]=data[k]||"");
      break;
    case "ideal": ["wake","morning","work","afternoon","evening","notes"].forEach(k=>state.idealDay[k]=data[k]||""); break;
    case "career":
      ["goal","why","today","target","tenYear"].forEach(k=>state.career[k]=data[k]||"");
      ["Q1","Q2","Q3","Q4"].forEach(q=>state.career.quarters[q]=data["quarter-"+q]||"");
      break;
    case "finance-settings":
      ["goal","why","moneyFloor","enough"].forEach(k=>state.finances[k]=data[k]||"");
      state.finances.target=Number(data.target)||0;
      break;
    case "goal":
      state.goals.push({id:uid(),title:data.title.trim(),area:data.area,quarter:data.quarter,dueDate:data.dueDate,progress:clamp(data.progress,0,100),description:data.description||"",createdAt:new Date().toISOString()});
      break;
    case "task":
      state.tasks.push({id:uid(),title:data.title.trim(),date:data.date,time:data.time||"",priority:data.priority||"Media",goalId:data.goalId||"",done:false});
      break;
    case "habit":
      state.habits.push({id:uid(),name:data.name.trim(),category:data.category||"Personal",targetDays:clamp(data.targetDays,1,7)});
      break;
    case "entry":
      state.finances.entries.push({id:uid(),description:data.description.trim(),type:data.type,amount:Math.abs(Number(data.amount)||0),date:data.date});
      break;
    case "debt":
      state.finances.debts.push({id:uid(),name:data.name.trim(),amount:Math.abs(Number(data.amount)||0),note:data.note||""});
      break;
    case "review":
      state.reviews.push({id:uid(),month:data.month,score:clamp(data.score,1,10),wins:data.wins||"",lessons:data.lessons||"",change:data.change||""});
      break;
    case "commitment": state.commitment=data.commitment||"";break;
    case "profile": state.profile.name=data.name.trim();state.profile.year=Number(data.year)||2027;break;
    default:return;
  }
  await LocalFirstStore.save(state);
  const backdrop=$(".modal-backdrop");if(backdrop)backdrop.remove();
  renderShell();setSaveState("Guardado en este dispositivo");toast("Cambios guardados.");
}
function deleteById(list,id){const index=list.findIndex(item=>item.id===id);if(index>=0)list.splice(index,1);}
function shiftMonth(delta){
  const parts=(state.ui.habitMonth||"2027-01").split("-").map(Number);
  const d=new Date(parts[0],parts[1]-1+delta,1);
  state.ui.habitMonth=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  renderShell();
}
async function compressImage(file){
  if(!file.type.startsWith("image/"))throw new Error("El archivo no es una imagen.");
  const image=await createImageBitmap(file);
  const max=1200,scale=Math.min(1,max/Math.max(image.width,image.height));
  const canvas=document.createElement("canvas");canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
  return {data:canvas.toDataURL("image/jpeg",.78),width:canvas.width,height:canvas.height};
}
async function addImages(files){
  for(const file of Array.from(files).slice(0,8)){
    try{const compressed=await compressImage(file);state.vision.images.push({id:uid(),name:file.name,data:compressed.data,width:compressed.width,height:compressed.height});}
    catch(error){toast(error.message||"No se pudo cargar una imagen.",true);}
  }
  await LocalFirstStore.save(state);renderShell();toast("Imágenes añadidas a tu visión.");
}
function exportBackup(){
  const backup={app:"Vision Board 2027",version:APP_VERSION,exportedAt:new Date().toISOString(),data:state};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");
  a.href=url;a.download="visionboard2027-respaldo-"+today()+".json";a.click();URL.revokeObjectURL(url);
  toast("Respaldo descargado.");
}
function importBackup(file){
  const reader=new FileReader();
  reader.onload=async()=>{
    try{
      const parsed=JSON.parse(reader.result);
      const data=parsed.data||parsed;
      if(!data||typeof data!=="object"||(!data.profile&&!data.vision&&!data.goals))throw new Error("El archivo no parece ser un respaldo de Vision Board.");
      if(!confirm("La importación reemplazará los datos actuales de este navegador. ¿Deseas continuar?"))return;
      const restored=normalize(data);Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,restored);await LocalFirstStore.save(state);renderShell();toast("Respaldo importado correctamente.");
    }catch(error){toast(error.message||"No se pudo importar el archivo.",true);}
  };
  reader.readAsText(file);
}
function toggleTask(id){
  const task=state.tasks.find(t=>t.id===id);if(task)task.done=!task.done;
  queueSave();renderShell();
}
async function handleClick(event){
  const page=event.target.closest("[data-page]");
  if(page){state.ui.page=page.dataset.page;queueSave();renderShell();return;}
  const button=event.target.closest("[data-action]");
  if(button){
    const action=button.dataset.action;
    if(action==="close-modal"){const node=$(".modal-backdrop");if(node)node.remove();return;}
    if(action==="toggle-sidebar"){state.ui.sidebarCollapsed=!state.ui.sidebarCollapsed;queueSave();renderShell();return;}
    if(action==="export"){exportBackup();return;}
    if(action==="print"){window.print();return;}
    if(action==="import"){ $("#backup-input").click();return;}

    if(action==="open-vision-board"){openVisionBoardFullscreen();return;}
    if(action==="close-vision-board"){document.querySelector(".vision-board-fullscreen")?.remove();return;}
    if(action==="preview-vision-image"){showVisionPhoto(button.dataset.imageId);return;}
    if(action==="close-vision-photo"){document.querySelector(".vision-image-viewer")?.remove();return;}
    if(action==="pick-vision-images"){$("#vision-image")?.click();return;}
    if(action==="profile"){openModal("profile");return;}
    if(action==="edit-vision"){document.querySelector("[data-vision-declaration]")?.scrollIntoView({behavior:"smooth",block:"start"});return;}
    if(action.startsWith("new-")){openModal(action);return;}
  }
  const taskToggle=event.target.closest("[data-toggle-task]");
  if(taskToggle){toggleTask(taskToggle.dataset.toggleTask);return;}
  const habitCell=event.target.closest("[data-habit-day]");
  if(habitCell){
    const id=habitCell.dataset.habitDay,date=habitCell.dataset.date;
    const entries=state.habitLogs[date]||[];
    state.habitLogs[date]=entries.includes(id)?entries.filter(x=>x!==id):entries.concat(id);
    queueSave();renderShell();return;
  }
  const shift=event.target.closest("[data-month-shift]");
  if(shift){shiftMonth(Number(shift.dataset.monthShift));return;}
  const week=event.target.closest("[data-week-shift]");
  if(week){state.ui.weekOffset=clamp(Number(state.ui.weekOffset)+Number(week.dataset.weekShift),-52,52);queueSave();renderShell();return;}
  const removeImage=event.target.closest("[data-remove-image]");
  if(removeImage){deleteById(state.vision.images,removeImage.dataset.removeImage);queueSave();renderShell();return;}
  const delGoal=event.target.closest("[data-delete-goal]");
  if(delGoal&&confirm("¿Eliminar este objetivo?")){deleteById(state.goals,delGoal.dataset.deleteGoal);queueSave();renderShell();return;}
  const delTask=event.target.closest("[data-delete-task]");
  if(delTask&&confirm("¿Eliminar esta tarea?")){deleteById(state.tasks,delTask.dataset.deleteTask);queueSave();renderShell();return;}
  const delHabit=event.target.closest("[data-delete-habit]");
  if(delHabit&&confirm("¿Eliminar este hábito? Sus marcas históricas se conservarán en el respaldo.")){deleteById(state.habits,delHabit.dataset.deleteHabit);queueSave();renderShell();return;}
  const delEntry=event.target.closest("[data-delete-entry]");
  if(delEntry&&confirm("¿Eliminar este movimiento?")){deleteById(state.finances.entries,delEntry.dataset.deleteEntry);queueSave();renderShell();return;}
  const delDebt=event.target.closest("[data-delete-debt]");
  if(delDebt&&confirm("¿Eliminar esta deuda?")){deleteById(state.finances.debts,delDebt.dataset.deleteDebt);queueSave();renderShell();return;}
  const delReview=event.target.closest("[data-delete-review]");
  if(delReview&&confirm("¿Eliminar esta revisión?")){deleteById(state.reviews,delReview.dataset.deleteReview);queueSave();renderShell();return;}
}
function handleProgress(event){
  const input=event.target.closest("[data-goal-progress]");
  if(!input)return;
  const goal=state.goals.find(g=>g.id===input.dataset.goalProgress);
  if(goal){goal.progress=clamp(input.value,0,100);queueSave();renderShell();}
}
window.VisionBoard = {
  getState:()=>state,
  save:async()=>{const ok=await LocalFirstStore.save(state);setSaveState(ok?"Guardado en este dispositivo":"No se pudo guardar");return ok;},
  queueSave,
  render:renderShell,
  navigate:id=>{state.ui.page=id;renderShell();},
  toast,
  uid,today,localISO,dateText,monthText,money,escapeHTML,icon,field,formActions,cardTitle,metricCard,progressBar,emptyState,weekDates,reflowVisionBoards
};
function setupEvents(){
  document.addEventListener("load",event=>{const image=event.target;if(image instanceof HTMLImageElement&&image.matches(".vision-image-open img"))rememberVisionImageDimensions(image);},true);
  window.addEventListener("resize",reflowVisionBoards,{passive:true});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"){document.querySelector(".vision-image-viewer")?.remove();document.querySelector(".vision-board-fullscreen")?.remove();}});

  document.addEventListener("click",handleClick);
  document.addEventListener("submit",event=>{
    const form=event.target.closest("form[data-form]");
    if(form){event.preventDefault();handleSubmit(form);}
  });
  document.addEventListener("change",event=>{
    if(event.target.id==="vision-image"&&event.target.files.length)addImages(event.target.files);
    if(event.target.id==="backup-input"&&event.target.files[0])importBackup(event.target.files[0]);
  });
  document.addEventListener("change",handleProgress);
  document.addEventListener("input",event=>{
    if(event.target.matches("[data-goal-progress]")){
      const goal=state.goals.find(g=>g.id===event.target.dataset.goalProgress);
      if(goal)goal.progress=clamp(event.target.value,0,100);
    }
  });
}
function injectUtilityInput(){
  const input=document.createElement("input");input.type="file";input.accept="application/json,.json";input.id="backup-input";input.hidden=true;
  document.body.appendChild(input);
}
async function boot(){
  setupEvents();
  await LocalFirstStore.init();
  const loaded=await LocalFirstStore.load();
  Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,loaded);
  state.version=APP_VERSION;
  if(!state.ui.page)state.ui.page="inicio";
  renderShell();
  injectUtilityInput();
  setSaveState("Guardado en este dispositivo");
  if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost")){
    navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("Service worker no disponible:",error));
  }
  console.info("Vision Board 2027 listo. Almacenamiento:",LocalFirstStore.getMode());
}
boot().catch(error=>{
  console.error(error);
  $("#app").innerHTML='<div class="boot-screen"><div class="boot-mark">V</div><p>No se pudo iniciar la aplicación. Recarga la página.</p></div>';
});
})();