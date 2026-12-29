(() => {
"use strict";

/* ==========================================================================
   Vision Board 2027 · Núcleo de la Aplicación (v3.0.0)
   Mantiene compatibilidad total con datos previos en IndexedDB y respaldos.
   ========================================================================== */

const APP_VERSION = "3.0.0";
const DB_NAME = "VisionBoard2027";
const DB_STORE = "workspace";
const STORAGE_KEY = "visionboard2027_backup_v1";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const uid = () => (window.crypto && crypto.randomUUID)
  ? crypto.randomUUID()
  : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
const clone = value => JSON.parse(JSON.stringify(value));
const escapeHTML = value => String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const localISO = date => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, "0"),
  String(date.getDate()).padStart(2, "0")
].join("-");
const today = () => localISO(new Date());
const parseISO = value => {
  const parts = String(value || "").split("-").map(Number);
  return new Date(parts[0] || 2027, (parts[1] || 1) - 1, parts[2] || 1);
};
const money = value => new Intl.NumberFormat("es-PE", {
  style: "currency", currency: "PEN", maximumFractionDigits: 2
}).format(Number(value) || 0);
const dateText = value => value
  ? new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric" }).format(parseISO(value))
  : "Sin fecha";
const monthText = value => {
  const d = parseISO(value + "-01");
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(d);
};
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || 0));
const sum = (items, fn) => items.reduce((total, item) => total + fn(item), 0);

const DEFAULT_STATE = {
  version: APP_VERSION,
  profile: { name: "Mi espacio", year: 2027 },
  vision: { description: "", word: "", oneThing: "", lessons: "", standards: "", nonNegotiables: "", images: [] },
  idealDay: { wake: "06:30", morning: "", work: "", afternoon: "", evening: "", notes: "" },
  career: { goal: "", why: "", today: "", target: "", tenYear: "", quarters: { Q1: "", Q2: "", Q3: "", Q4: "" } },
  finances: { goal: "", why: "", moneyFloor: "", enough: "", target: 12000, entries: [], debts: [] },
  goals: [],
  tasks: [],
  habits: [],
  habitLogs: {},
  reviews: [],
  commitment: "",
  extensions: {},
  ui: {
    page: "inicio",
    habitMonth: "2027-01",
    weekOffset: 0,
    sidebarCollapsed: false,
    theme: "auto",
    soundEnabled: true,
    visionFilter: "Todas",
    goalFilter: "Todos",
    financeFilter: "all"
  }
};

let state = clone(DEFAULT_STATE);
let db = null;
let persistenceMode = "local";
let saveTimer = null;
let lastRenderedPage = null;

// Navegación principal organizada por intención
const NAV = [
  { group: "TU DIRECCIÓN", items: [
    { id: "inicio", label: "Resumen", icon: "grid" },
    { id: "vision", label: "Mi visión", icon: "sun" },
    { id: "ideal", label: "Mi día ideal", icon: "clock" }
  ]},
  { group: "TU PLAN", items: [
    { id: "career", label: "Carrera y proyectos", icon: "briefcase" },
    { id: "finances", label: "Finanzas", icon: "wallet" },
    { id: "goals", label: "Objetivos anuales", icon: "target" },
    { id: "weekly", label: "Planificador semanal", icon: "calendar" }
  ]},
  { group: "TU CONSTANCIA", items: [
    { id: "habits", label: "Seguimiento de hábitos", icon: "check" },
    { id: "reviews", label: "Revisión mensual", icon: "book" },
    { id: "commitment", label: "Mi compromiso", icon: "feather" }
  ]}
];
const ALL_NAV = NAV.flatMap(group => group.items);

const PAGE_INFO = {
  inicio: ["TU ESPACIO PERSONAL", "Tu 2027, con intención.", "Un lugar para convertir lo que imaginas en decisiones y acciones concretas."],
  vision: ["01 · DIRECCIÓN", "La vida que quieres construir.", "Define tu visión, tus estándares y aquello que no estás dispuesto a negociar."],
  ideal: ["02 · RITMO DE VIDA", "Un martes cualquiera.", "Diseña un día cotidiano que se parezca a la vida que quieres vivir."],
  career: ["03 · DESARROLLO", "Carrera y proyectos.", "Dale dirección a tu crecimiento profesional y divide tus avances por trimestre."],
  finances: ["04 · TRANQUILIDAD", "Tus finanzas, con claridad.", "Registra movimientos, observa tu ahorro y mantén visibles tus compromisos."],
  goals: ["05 · RESULTADOS", "Objetivos anuales.", "Convierte tus grandes objetivos en hitos medibles y revisables."],
  weekly: ["06 · EJECUCIÓN", "Una semana a la vez.", "Organiza tus prioridades y lleva tus objetivos a tu calendario real."],
  habits: ["07 · CONSTANCIA", "Los hábitos que te construyen.", "Registra tus pequeños compromisos y observa tu constancia."],
  reviews: ["08 · APRENDIZAJE", "Cierra el mes con intención.", "Reconoce tus avances, identifica lo que aprendiste y ajusta el rumbo."],
  commitment: ["09 · PROMESA PERSONAL", "Ya lo decidiste.", "Deja por escrito el compromiso al que volverás cuando la motivación baje."]
};

// Biblioteca de iconos vectoriales (SVG en línea)
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h.01M3 5l14-2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h2m3 0h2m-7 3h2"/>',
  check: '<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 4.5v15A2.5 2.5 0 0 1 6.5 17H20"/>',
  feather: '<path d="M20.5 3.5c-4-2-11 1-14 6-2 3-2 7-1 10 3 1 7 1 10-1 5-3 8-10 6-14Z"/><path d="M4 20c4-5 7-8 13-12M9 15l-1-4m5 0 3 1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-6 5-5 5 5m-5-5v12"/>',
  checkmark: '<path d="m5 12 4 4L19 6"/>',
  shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h2.5a5 5 0 0 0 4-2l7-8a5 5 0 0 1 4-2H22"/><path d="M2 6h2.5a5 5 0 0 1 4 2l7 8a5 5 0 0 0 4 2H22"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  trend: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  trash: '<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V4h6v2m-5 4v7m4-7v7"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  printer: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="m19 3 .9 2.1L22 6l-2.1.9L19 9l-.9-2.1L16 6l2.1-.9Z"/>',
  timer: '<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
  play: '<path d="m7 4 12 8-12 8Z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.2 1c0 1.8-2.6 2.3-2.6 4"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.3 8.4 4.5 4.5 0 0 0 7 18Z"/>',
  flame: '<path d="M12 2c1 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2.1.9-3.9 2-5.4.2 1.8 1.2 2.9 2.2 3.1C11 6.7 11.4 4.4 12 2Z"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="m9 12.5-1.5 9 4.5-2.6 4.5 2.6-1.5-9"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5Z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  volumeOff: '<path d="M11 5 6 9H3v6h3l5 4Z"/><path d="m16 9 5 6m0-6-5 6"/>',
  external: '<path d="M14 4h6v6M10 14 20 4"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8L6.9 13l1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 .9Z"/>'
};

function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.grid) + '</svg>';
}

function toast(message, error = false) {
  const region = $("#toast-region");
  if (!region) return;
  const node = document.createElement("div");
  node.className = "toast" + (error ? " error" : "");
  node.setAttribute("role", error ? "alert" : "status");
  node.textContent = message;
  region.appendChild(node);
  setTimeout(() => {
    node.style.opacity = "0";
    node.style.transform = "translate3d(0, 8px, 0)";
    node.style.transition = "opacity 180ms ease, transform 180ms ease";
    setTimeout(() => node.remove(), 200);
  }, 3200);
}

function setSaveState(label, savingNow = false) {
  const el = $(".save-state span");
  const dot = $(".save-dot");
  if (el) el.textContent = label;
  if (dot) dot.classList.toggle("is-saving", Boolean(savingNow));
}

// Gestión de tema claro y modo noche editorial
function resolveTheme() {
  const pref = state.ui?.theme || "auto";
  if (pref === "dark" || pref === "light") return pref;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme() {
  const current = resolveTheme();
  document.documentElement.dataset.theme = current;
  const meta = $("#meta-theme-color");
  if (meta) meta.setAttribute("content", current === "dark" ? "#141713" : "#f4f1e9");
  return current;
}

function toggleTheme() {
  const next = resolveTheme() === "dark" ? "light" : "dark";
  state.ui.theme = next;
  applyTheme();
  queueSave();
  renderShell();
  toast(next === "dark" ? "Modo noche editorial activado." : "Modo papel editorial activado.");
}

// Normaliza y completa propiedades faltantes para preservar compatibilidad con versiones previas
function normalize(data) {
  const merged = Object.assign(clone(DEFAULT_STATE), data || {});
  merged.profile = Object.assign(clone(DEFAULT_STATE.profile), merged.profile || {});
  merged.vision = Object.assign(clone(DEFAULT_STATE.vision), merged.vision || {});
  merged.idealDay = Object.assign(clone(DEFAULT_STATE.idealDay), merged.idealDay || {});
  merged.career = Object.assign(clone(DEFAULT_STATE.career), merged.career || {});
  merged.career.quarters = Object.assign({}, DEFAULT_STATE.career.quarters, merged.career.quarters || {});
  merged.finances = Object.assign(clone(DEFAULT_STATE.finances), merged.finances || {});
  merged.extensions = Object.assign({}, merged.extensions || {});
  merged.ui = Object.assign(clone(DEFAULT_STATE.ui), merged.ui || {});
  ["goals", "tasks", "habits", "reviews"].forEach(key => { if (!Array.isArray(merged[key])) merged[key] = []; });
  if (!merged.habitLogs || typeof merged.habitLogs !== "object") merged.habitLogs = {};
  if (!Array.isArray(merged.vision.images)) merged.vision.images = [];
  if (!Array.isArray(merged.finances.entries)) merged.finances.entries = [];
  if (!Array.isArray(merged.finances.debts)) merged.finances.debts = [];
  return merged;
}

/* Almacenamiento local primero: IndexedDB principal y localStorage como respaldo secundario */
const LocalFirstStore = {
  async init() {
    if (!("indexedDB" in window)) {
      persistenceMode = "localStorage";
      return;
    }
    try {
      db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(DB_STORE)) {
            request.result.createObjectStore(DB_STORE);
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      persistenceMode = "indexedDB";
    } catch (error) {
      console.warn("IndexedDB no disponible:", error);
      persistenceMode = "localStorage";
    }
  },
  async load() {
    if (db) {
      try {
        const result = await new Promise((resolve, reject) => {
          const tx = db.transaction(DB_STORE, "readonly");
          const request = tx.objectStore(DB_STORE).get("main");
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
        if (result) return normalize(result);
      } catch (error) {
        console.warn("No se pudo leer IndexedDB:", error);
      }
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (error) {
      console.warn("No se pudo leer el respaldo local:", error);
    }
    return clone(DEFAULT_STATE);
  },
  async save(data) {
    let saved = false;
    if (db) {
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(DB_STORE, "readwrite");
          tx.objectStore(DB_STORE).put(data, "main");
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        saved = true;
      } catch (error) {
        console.warn("IndexedDB no pudo guardar:", error);
      }
    }
    try {
      const serialized = JSON.stringify(data);
      if (serialized.length < 3500000) localStorage.setItem(STORAGE_KEY, serialized);
      saved = true;
    } catch (error) {
      console.warn("El respaldo secundario no se pudo actualizar:", error);
    }
    return saved;
  },
  getMode() { return persistenceMode; }
};

function queueSave() {
  setSaveState("Guardando...", true);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const ok = await LocalFirstStore.save(state);
    setSaveState(ok ? "Guardado en este dispositivo" : "No se pudo guardar", false);
  }, 220);
}

// Diálogo editorial asíncrono en reemplazo de window.confirm()
function confirmDialog(options = {}) {
  const {
    title = "¿Confirmas esta acción?",
    message = "Esta acción no se puede deshacer.",
    confirmLabel = "Confirmar",
    cancelLabel = "Cancelar",
    danger = true
  } = typeof options === "string" ? { message: options } : options;

  return new Promise(resolve => {
    const previous = $(".confirm-backdrop");
    if (previous) previous.remove();

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop confirm-backdrop";
    backdrop.innerHTML =
      '<section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">' +
        '<div class="modal-head">' +
          '<h2 id="confirm-title">' + escapeHTML(title) + '</h2>' +
          '<button type="button" class="modal-close" data-confirm-choice="cancel" aria-label="Cancelar" data-tooltip="Cancelar y cerrar esta ventana (Esc)">×</button>' +
        '</div>' +
        '<p class="confirm-message">' + escapeHTML(message) + '</p>' +
        '<div class="field-actions">' +
          '<button type="button" class="btn btn-secondary" data-confirm-choice="cancel">' + escapeHTML(cancelLabel) + '</button>' +
          '<button type="button" class="btn ' + (danger ? "btn-danger" : "") + '" data-confirm-choice="ok">' + escapeHTML(confirmLabel) + '</button>' +
        '</div>' +
      '</section>';

    const finish = result => {
      document.removeEventListener("keydown", onKey, true);
      backdrop.remove();
      resolve(result);
    };
    const onKey = ev => {
      if (ev.key === "Escape") { ev.stopPropagation(); finish(false); }
    };

    backdrop.addEventListener("click", ev => {
      if (ev.target === backdrop) { finish(false); return; }
      const btn = ev.target.closest("[data-confirm-choice]");
      if (btn) finish(btn.dataset.confirmChoice === "ok");
    });

    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(backdrop);
    backdrop.querySelector('[data-confirm-choice="ok"]')?.focus();
  });
}

function pageTitle(id) {
  const info = PAGE_INFO[id]
    || (window.VisionBoardExtensions && window.VisionBoardExtensions.pageInfo && window.VisionBoardExtensions.pageInfo[id])
    || PAGE_INFO.inicio;
  return '<div class="page-head">' +
    '<div><div class="eyebrow">' + info[0] + '</div><h1 class="page-title">' + info[1] + '</h1><p class="page-description">' + info[2] + '</p></div>' +
    '<div class="date-label">' + new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()) + '</div>' +
  '</div>';
}

function navButton(item, active) {
  return '<button class="nav-item ' + (active ? "active" : "") + '" data-page="' + item.id + '" aria-label="' + escapeHTML(item.label) + '" ' + (active ? 'aria-current="page"' : "") + '>' +
    icon(item.icon) + '<span>' + escapeHTML(item.label) + '</span></button>';
}

// Renderizado principal con soporte de View Transitions API
function performRender() {
  const pageChanged = lastRenderedPage !== state.ui.page;
  lastRenderedPage = state.ui.page;
  const savedSidebarScroll = $(".sidebar") ? $(".sidebar").scrollTop : 0;
  const extensionNav = window.VisionBoardExtensions && window.VisionBoardExtensions.navItems
    ? window.VisionBoardExtensions.navItems
    : [];

  const side = NAV.map(group =>
    '<div class="nav-label">' + group.group + '</div><div class="nav-list">' +
      group.items.map(item => navButton(item, state.ui.page === item.id)).join("") +
    '</div>'
  ).join("") + (extensionNav.length
    ? '<div class="nav-label">TU VIDA EN EQUILIBRIO</div><div class="nav-list">' +
        extensionNav.map(item => navButton(item, state.ui.page === item.id)).join("") +
      '</div>'
    : "");

  const mobileItems = ALL_NAV.concat(extensionNav);
  const active = mobileItems.find(item => item.id === state.ui.page)
    || (state.ui.page === "more" ? { label: "Más módulos" } : ALL_NAV[0]);
  const initial = (state.profile.name || "M").trim().charAt(0).toUpperCase() || "M";
  const isDark = resolveTheme() === "dark";
  const focusStatus = window.VisionBoardFocus?.getTopbarState?.() || { running: false, text: "" };

  $("#app").innerHTML =
  '<div class="app-shell ' + (state.ui.sidebarCollapsed ? "sidebar-collapsed" : "sidebar-expanded") + '">' +
    '<aside class="sidebar" aria-label="Menú principal">' +
      '<div class="brand">' +
        '<button type="button" class="brand-toggle" data-action="toggle-sidebar" aria-label="' + (state.ui.sidebarCollapsed ? "Desplegar" : "Plegar") + ' barra lateral" aria-expanded="' + (!state.ui.sidebarCollapsed) + '">' +
          '<span class="brand-mark" aria-hidden="true"><img src="./favicon.svg" alt="" width="42" height="42"></span>' +
          '<span class="brand-copy"><span class="brand-name">Vision Board</span><span class="brand-sub">DOS MIL VEINTISIETE</span></span>' +
          '<span class="brand-toggle-icon" aria-hidden="true">' + icon(state.ui.sidebarCollapsed ? "chevronRight" : "chevronLeft") + '</span>' +
        '</button>' +
      '</div>' +
      side +
      '<div class="sidebar-spacer"></div>' +
      '<div class="sidebar-note"><strong>Un año con intención.</strong>Pequeños pasos. Decisiones claras. Progreso real.</div>' +
      '<div class="sidebar-footer"><div class="avatar">' + escapeHTML(initial) + '</div><div class="user-meta"><strong>' + escapeHTML(state.profile.name || "Mi espacio") + '</strong><span>Mi plan personal · ' + escapeHTML(state.profile.year || 2027) + '</span></div></div>' +
    '</aside>' +
    '<main class="main" id="contenido-principal">' +
      '<header class="topbar">' +
        '<div class="mobile-brand"><img src="./favicon.svg" alt="" width="30" height="30"><span>Vision Board 2027</span></div>' +
        '<div class="crumb">MI ESPACIO <span class="muted">/</span> <strong>' + escapeHTML(active.label.toUpperCase()) + '</strong></div>' +
        '<div class="top-actions">' +
          '<div class="save-state"><i class="save-dot"></i><span>Guardado en este dispositivo</span></div>' +
          '<button type="button" class="cmd-trigger-btn" data-action="command-palette" aria-label="Buscar o ejecutar comando" data-tooltip-title="Buscar y comandos" data-tooltip="Abre el buscador rápido para saltar a cualquier módulo, encontrar metas o lanzar acciones al instante." data-tooltip-shortcut="Ctrl+K">' +
            icon("search") + '<span class="cmd-label">Buscar...</span><kbd>Ctrl+K</kbd>' +
          '</button>' +
          '<button type="button" class="icon-btn focus-btn-top ' + (focusStatus.running ? "is-running" : "") + '" data-action="toggle-focus" aria-label="Temporizador de enfoque Pomodoro" data-tooltip-title="Estudio de enfoque" data-tooltip="Abre el temporizador Pomodoro (25/50/5 min) para concentrarte en una tarea o sesión de estudio.">' +
            icon("timer") + (focusStatus.running ? '<span class="focus-top-time">' + escapeHTML(focusStatus.text) + '</span>' : "") +
          '</button>' +
          '<button type="button" class="icon-btn hide-mobile" data-action="open-guide" aria-label="Abrir guía paso a paso" data-tooltip-title="Guía paso a paso" data-tooltip="Inicia el tutorial interactivo que te muestra cómo construir tu Vision Board y llevarlo a la acción.">' +
            icon("help") +
          '</button>' +
          '<button type="button" class="icon-btn" data-action="toggle-theme" aria-label="Cambiar entre modo claro y modo noche" data-tooltip-title="' + (isDark ? "Modo papel editorial" : "Modo noche editorial") + '" data-tooltip="' + (isDark ? "Cambia al tema claro cálido de lectura diurna." : "Activa el tema oscuro editorial para descansar la vista de noche.") + '">' +
            icon(isDark ? "sun" : "moon") +
          '</button>' +
          '<button type="button" class="icon-btn" data-action="profile" aria-label="Personalizar perfil" data-tooltip-title="Personalizar perfil" data-tooltip="Edita tu nombre, el año de planificación y tus preferencias de sonido para celebraciones.">' +
            icon("settings") +
          '</button>' +
          '<button type="button" class="icon-btn" data-action="export" aria-label="Exportar respaldo JSON" data-tooltip-title="Exportar respaldo" data-tooltip="Descarga una copia completa de tus datos, metas y fotos en formato JSON para guardarlos seguros.">' +
            icon("download") +
          '</button>' +
          '<button type="button" class="icon-btn" data-action="import" aria-label="Importar respaldo JSON" data-tooltip-title="Importar respaldo" data-tooltip="Restaura un archivo JSON exportado previamente para recuperar toda tu información.">' +
            icon("upload") +
          '</button>' +
          '<button type="button" class="icon-btn hide-mobile" data-action="print" aria-label="Imprimir o guardar en PDF" data-tooltip-title="Imprimir o PDF" data-tooltip="Prepara la vista actual con formato editorial limpio para imprimirla o guardarla como PDF.">' +
            icon("printer") +
          '</button>' +
        '</div>' +
      '</header>' +
      '<section class="content' + (pageChanged ? " page-enter" : "") + '">' + renderPage() + '</section>' +
    '</main>' +
    '<nav class="mobile-bottom" aria-label="Navegación rápida móvil">' +
      ["inicio", "vision", "goals", "weekly", "more"].map(id => {
        const item = mobileItems.find(x => x.id === id) || { id, label: "Más", icon: "grid" };
        return '<button type="button" data-page="' + item.id + '" class="' + (state.ui.page === item.id ? "active" : "") + '">' +
          icon(item.icon) + '<span>' + escapeHTML(item.label) + '</span></button>';
      }).join("") +
    '</nav>' +
  '</div>';

  const newSidebar = $(".sidebar");
  if (newSidebar) newSidebar.scrollTop = savedSidebarScroll;
  if (state.ui.page === "vision" || document.querySelector(".vision-board-fullscreen")) {
    requestAnimationFrame(reflowVisionBoards);
  }

  // Notifica a los módulos de mejoras visuales (contadores, anillo SVG, Rueda de la Vida, etc.)
  document.dispatchEvent(new CustomEvent("vb:rendered", {
    detail: { page: state.ui.page, pageChanged }
  }));
}

function renderShell() {
  performRender();
}

function navigate(id) {
  if (!id || state.ui.page === id) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const commit = () => {
    state.ui.page = id;
    queueSave();
    performRender();
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (typeof document.startViewTransition === "function" && !reduced) {
    document.startViewTransition(commit);
  } else {
    commit();
  }
}

function renderPage() {
  const renderers = {
    inicio: renderDashboard,
    vision: renderVision,
    ideal: renderIdealDay,
    career: renderCareer,
    finances: renderFinances,
    goals: renderGoals,
    weekly: renderWeekly,
    habits: renderHabits,
    reviews: renderReviews,
    commitment: renderCommitment
  };
  const extensionRenderer = window.VisionBoardExtensions && window.VisionBoardExtensions.renderers && window.VisionBoardExtensions.renderers[state.ui.page];
  return extensionRenderer ? extensionRenderer() : (renderers[state.ui.page] || renderDashboard)();
}

function cardTitle(title, kicker, action) {
  return '<div class="card-title-row"><div><div class="card-kicker">' + (kicker || "") + '</div><h2 class="card-title">' + title + '</h2></div>' + (action || "") + '</div>';
}

function progressBar(value, tone = "") {
  const cls = typeof tone === "boolean" ? (tone ? "gold" : "") : tone;
  return '<div class="progress ' + cls + '"><span style="width:' + clamp(value, 0, 100) + '%"></span></div>';
}

function emptyState(title, copy, action, label) {
  return '<div class="empty"><strong>' + title + '</strong>' + copy + (action ? '<div class="mt-12"><button type="button" class="btn btn-secondary btn-small" data-action="' + action + '">' + label + '</button></div>' : "") + '</div>';
}

function averageGoalProgress() {
  return state.goals.length ? Math.round(sum(state.goals, g => Number(g.progress) || 0) / state.goals.length) : 0;
}

function financeTotals() {
  const entries = state.finances.entries || [];
  return {
    income: sum(entries.filter(e => e.type === "income"), e => Number(e.amount) || 0),
    expenses: sum(entries.filter(e => e.type === "expense"), e => Number(e.amount) || 0),
    savings: sum(entries.filter(e => e.type === "saving"), e => Number(e.amount) || 0),
    debt: sum(state.finances.debts || [], d => Number(d.amount) || 0)
  };
}

function weekDates(offset) {
  const current = new Date();
  const day = (current.getDay() + 6) % 7;
  const start = new Date(current.getFullYear(), current.getMonth(), current.getDate() - day + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function metricCard(label, value, foot, ico) {
  return '<div class="card metric-card spotlight-surface">' +
    '<div class="metric-top"><span>' + label + '</span><i class="metric-icon">' + icon(ico) + '</i></div>' +
    '<div class="metric-value">' + value + '</div>' +
    '<div class="metric-foot">' + foot + '</div>' +
  '</div>';
}

function field(label, name, value, options = {}) {
  const type = options.type || "text";
  const placeholder = options.placeholder || "";
  const full = options.full ? " full" : "";
  const help = options.help ? '<small>' + options.help + '</small>' : "";
  if (type === "textarea") {
    return '<div class="field' + full + '"><label for="' + name + '">' + label + '</label><textarea id="' + name + '" name="' + name + '" placeholder="' + escapeHTML(placeholder) + '" ' + (options.required ? "required" : "") + '>' + escapeHTML(value || "") + '</textarea>' + help + '</div>';
  }
  if (type === "select") {
    return '<div class="field' + full + '"><label for="' + name + '">' + label + '</label><select id="' + name + '" name="' + name + '" ' + (options.required ? "required" : "") + '>' + (options.options || []).map(o => '<option value="' + escapeHTML(o.value) + '" ' + (String(value) === String(o.value) ? "selected" : "") + '>' + escapeHTML(o.label) + '</option>').join("") + '</select>' + help + '</div>';
  }
  if (type === "checkbox") {
    return '<div class="field' + full + '"><label class="inline-actions" style="cursor:pointer"><input type="checkbox" id="' + name + '" name="' + name + '" ' + (value ? "checked" : "") + ' style="width:18px;height:18px;min-height:auto;accent-color:var(--olive)"><span>' + label + '</span></label>' + help + '</div>';
  }
  return '<div class="field' + full + '"><label for="' + name + '">' + label + '</label><input id="' + name + '" name="' + name + '" type="' + type + '" value="' + escapeHTML(value == null ? "" : value) + '" placeholder="' + escapeHTML(placeholder) + '" ' + (options.min != null ? 'min="' + options.min + '"' : "") + ' ' + (options.max != null ? 'max="' + options.max + '"' : "") + ' ' + (options.step ? 'step="' + options.step + '"' : "") + ' ' + (options.required ? "required" : "") + '>' + help + '</div>';
}

function formActions(label) {
  return '<div class="field-actions"><button type="submit" class="btn">' + label + '</button></div>';
}

// Renderizadores base (complementados y mejorados en features.js)
function renderDashboard() {
  const pct = averageGoalProgress();
  const done = state.goals.filter(g => Number(g.progress) >= 100).length;
  const totals = financeTotals();
  const tasks = state.tasks.filter(t => !t.done).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 4);
  const todayDone = state.habits.filter(h => (state.habitLogs[today()] || []).includes(h.id)).length;
  const habitPct = state.habits.length ? Math.round(todayDone / state.habits.length * 100) : 0;
  const goalsHTML = state.goals.length
    ? '<div class="goal-list">' + state.goals.slice(0, 4).map(g => '<div class="goal-row"><div><div class="goal-name">' + escapeHTML(g.title) + '</div><div class="goal-meta">' + escapeHTML(g.area || "Personal") + ' · ' + escapeHTML(g.quarter || "Sin trimestre") + '</div></div><div class="goal-progress"><div class="progress-label"><span>Avance</span><strong>' + clamp(g.progress, 0, 100) + '%</strong></div>' + progressBar(g.progress) + '</div></div>').join("") + '</div>'
    : emptyState("Tu primera meta empieza aquí", "Crea un objetivo que quieras alcanzar durante 2027.", "new-goal", "Crear objetivo");
  const taskHTML = tasks.length
    ? '<div class="task-list">' + tasks.map(t => '<div class="task-item"><button type="button" class="task-check" data-toggle-task="' + t.id + '" aria-label="Completar tarea"></button><div class="task-text">' + escapeHTML(t.title) + '<div class="task-date">' + dateText(t.date) + '</div></div></div>').join("") + '</div>'
    : emptyState("Tu agenda está despejada", "Añade una acción pequeña que te acerque a una meta.", "new-task", "Añadir tarea");
  return pageTitle("inicio") +
    '<div class="hero-card"><div class="hero-copy"><div class="hero-kicker">TU PLAN · TU PROCESO · TU AÑO</div><h2 class="hero-title">No se trata de empezar de nuevo. Se trata de avanzar con intención.</h2><p>Diseña tu dirección, cuida tus hábitos y convierte cada semana en progreso real.</p><button type="button" class="btn hero-cta" data-page="vision">Revisar mi visión ' + icon("arrow") + '</button></div><div class="hero-progress"><div class="ring" style="--p:' + pct + '%"><span class="ring-value">' + pct + '%</span></div><div class="ring-caption">PROGRESO DE OBJETIVOS</div></div></div>' +
    '<div class="grid grid-4 section-space">' +
      metricCard("Objetivos alcanzados", done + " / " + state.goals.length, "metas completadas", "target") +
      metricCard("Progreso promedio", pct + "%", "avance de tus objetivos", "trend") +
      metricCard("Ahorro registrado", money(totals.savings), "de " + money(state.finances.target || 0), "wallet") +
      metricCard("Hábitos de hoy", todayDone + " / " + state.habits.length, habitPct + "% de cumplimiento", "check") +
    '</div>' +
    '<div class="grid grid-2 section-space"><div class="card">' + cardTitle("Objetivos prioritarios", "LO QUE ESTÁS CONSTRUYENDO", '<button type="button" class="link-btn" data-page="goals">Ver todos →</button>') + goalsHTML + '</div><div class="card">' + cardTitle("Próximas acciones", "TU SIGUIENTE PASO", '<button type="button" class="link-btn" data-page="weekly">Ver semana →</button>') + taskHTML + '</div></div>';
}

function reflowVisionBoards() {
  const grids = Array.from(document.querySelectorAll(".vision-board-grid"));
  grids.forEach(grid => {
    const cards = Array.from(grid.querySelectorAll(".collage-item"));
    if (!cards.length) return;
    const gridStyle = getComputedStyle(grid);
    const horizontalPadding = (parseFloat(gridStyle.paddingLeft) || 0) + (parseFloat(gridStyle.paddingRight) || 0);
    const usableWidth = Math.max(1, grid.clientWidth - horizontalPadding);
    const trackWidth = usableWidth / 22;

    const aspectRatio = card => {
      const photo = card.querySelector(".vision-image-open img");
      if (photo && photo.naturalWidth > 0 && photo.naturalHeight > 0) return photo.naturalWidth / photo.naturalHeight;
      if (card.classList.contains("vision-quote")) {
        const length = card.querySelector("p")?.textContent?.length || 0;
        return Math.max(0.72, Math.min(1.08, 1.02 - length / 260));
      }
      const storedWidth = Number(card.dataset.imageWidth) || 0;
      const storedHeight = Number(card.dataset.imageHeight) || 0;
      return storedWidth > 0 && storedHeight > 0 ? storedWidth / storedHeight : 1;
    };

    const placeColumns = (columns, starts, span, rowHeight, overlapRows, prefix) => {
      const nextRows = Array(columns).fill(0);
      const initialOffsets = columns === 3 ? [1, 3, 2] : [1, 3];
      cards.forEach((card, index) => {
        const column = index % columns;
        const ratio = Math.max(0.25, aspectRatio(card));
        const tileWidth = trackWidth * span;
        const rows = Math.max(12, Math.ceil(tileWidth / (ratio * rowHeight)));
        const top = nextRows[column] === 0 ? initialOffsets[column] : Math.max(1, nextRows[column] - overlapRows);
        card.style.setProperty("--" + prefix + "-col", starts[column]);
        card.style.setProperty("--" + prefix + "-row", top);
        card.style.setProperty("--" + prefix + "-span", span);
        card.style.setProperty("--" + prefix + "-rowspan", rows);
        card.style.setProperty("--board-order", index);
        nextRows[column] = top + rows;
      });
    };

    placeColumns(3, [1, 8, 15], 8, 12, 4, "board");
    placeColumns(2, [1, 11], 12, 10, 4, "mobile");
  });
}

function rememberVisionImageDimensions(image) {
  if (!image || !image.naturalWidth || !image.naturalHeight) return;
  const card = image.closest(".vision-tile");
  const control = image.closest(".vision-image-open");
  const id = card?.dataset.boardItem || control?.dataset.imageId || control?.dataset.id || "";
  const item = (state.vision.images || []).find(photo => photo.id === id);
  if (item && (Number(item.width) !== image.naturalWidth || Number(item.height) !== image.naturalHeight)) {
    item.width = image.naturalWidth;
    item.height = image.naturalHeight;
    queueSave();
  }
  if (card) {
    card.dataset.imageWidth = image.naturalWidth;
    card.dataset.imageHeight = image.naturalHeight;
  }
  reflowVisionBoards();
}

function renderVision() {
  const v = state.vision;
  return pageTitle("vision") +
    '<form class="card" data-form="vision"><div class="form-grid">' +
      field("Describe tu vida al 31 de diciembre de 2027", "description", v.description, { type: "textarea", full: true }) +
      field("Mi palabra para el año", "word", v.word) +
      field("La única cosa que facilita todo lo demás", "oneThing", v.oneThing) +
    '</div>' + formActions("Guardar mi visión") + '</form>';
}

function openVisionBoardFullscreen() {
  const board = $("#vision-board");
  if (!board) return;
  const copy = board.cloneNode(true);
  copy.id = "vision-board-full";
  copy.querySelectorAll(".photo-remove,.size-toggle").forEach(button => button.remove());
  const overlay = document.createElement("div");
  overlay.className = "vision-board-fullscreen";
  overlay.innerHTML = '<div class="vision-board-fullscreen-panel" role="dialog" aria-modal="true" aria-label="Vision board completo">' +
    '<header class="vision-board-fullscreen-header"><div><div class="eyebrow">TU TABLERO VISUAL · 2027</div><h2>La vida que quieres construir.</h2><p>' + state.vision.images.length + ' fotografías</p></div><button type="button" class="vision-board-close" data-action="close-vision-board" aria-label="Cerrar vision board">×</button></header>' +
    '<div class="vision-board-fullscreen-body"></div></div>';
  overlay.querySelector(".vision-board-fullscreen-body").appendChild(copy);
  overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  overlay.querySelector(".vision-board-close")?.focus();
}

function showVisionPhoto(id) {
  const item = (state.vision.images || []).find(image => image.id === id);
  if (!item) return;
  const overlay = document.createElement("div");
  overlay.className = "vision-image-viewer";
  overlay.innerHTML = '<button type="button" class="vision-image-close" data-action="close-vision-photo" aria-label="Cerrar fotografía">×</button><figure><img src="' + item.data + '" alt="' + escapeHTML(item.caption || "Fotografía de mi visión") + '">' + (item.caption ? '<figcaption>' + escapeHTML(item.caption) + '</figcaption>' : "") + '</figure>';
  overlay.addEventListener("click", event => { if (!event.target.closest("img")) overlay.remove(); });
  document.body.appendChild(overlay);
  overlay.querySelector(".vision-image-close")?.focus();
}

function renderIdealDay() {
  const d = state.idealDay;
  return pageTitle("ideal") +
    '<div class="card"><div class="card-title-row"><div><div class="card-kicker">TU RUTINA IDEAL</div><h2 class="card-title">Así se ve un día que te hace bien</h2></div><span class="pill gold">Un martes cualquiera</span></div>' +
    '<p class="form-note">No diseñes un día de vacaciones. Imagina un día normal, posible y sostenible. ¿Cómo quieres distribuir tu energía?</p>' +
    '<form class="mt-18" data-form="ideal"><div class="form-grid">' +
      field("¿A qué hora despiertas?", "wake", d.wake, { type: "time" }) +
      field("Mañana · cómo empiezas", "morning", d.morning, { type: "textarea", placeholder: "Rutina, desayuno, movimiento, lectura..." }) +
      field("Trabajo y propósito", "work", d.work, { type: "textarea", placeholder: "En qué trabajas y cómo organizas tu jornada..." }) +
      field("Tarde · energía y crecimiento", "afternoon", d.afternoon, { type: "textarea", placeholder: "Estudio, proyectos, entrenamiento..." }) +
      field("Noche · descanso y relaciones", "evening", d.evening, { type: "textarea", placeholder: "Tiempo personal, familia, desconexión..." }) +
      field("Detalles que hacen especial este día", "notes", d.notes, { type: "textarea", full: true, placeholder: "¿Qué sensaciones, personas o pequeños rituales forman parte de tu día ideal?" }) +
    '</div>' + formActions("Guardar mi día ideal") + '</form></div>';
}

function renderCareer() {
  const c = state.career;
  return pageTitle("career") +
    '<form class="card" data-form="career"><div class="form-grid">' +
      field("Mi gran objetivo profesional de 2027", "goal", c.goal, { type: "textarea", full: true, placeholder: "¿Qué quiero conseguir en mi carrera o proyecto?" }) +
      field("Por qué es importante para mí", "why", c.why, { type: "textarea", full: true, placeholder: "¿Qué cambiaría en mi vida si lo consigo?" }) +
      field("Mi situación actual", "today", c.today, { type: "textarea", placeholder: "Punto de partida, experiencia, habilidades..." }) +
      field("Mi situación deseada al cerrar 2027", "target", c.target, { type: "textarea", placeholder: "Resultado concreto que quiero alcanzar..." }) +
      field("Mi visión a 10 años", "tenYear", c.tenYear, { type: "textarea", full: true, placeholder: "¿Qué quiero haber construido profesionalmente?" }) +
    '</div><div class="divider"></div>' + cardTitle("Mi ruta por trimestres", "DE LA INTENCIÓN A LA ACCIÓN") +
    '<div class="form-grid">' + ["Q1", "Q2", "Q3", "Q4"].map((q, i) =>
      field(q + " · " + ["Enero a marzo", "Abril a junio", "Julio a septiembre", "Octubre a diciembre"][i], "quarter-" + q, c.quarters[q], { type: "textarea", placeholder: "¿Qué resultado o hito quiero lograr?" })
    ).join("") + '</div>' + formActions("Guardar mi plan profesional") + '</form>';
}

function renderFinances() {
  return pageTitle("finances") + emptyState("Cargando Finanzas 2.0", "Un momento mientras se preparan tus indicadores.", "new-entry", "Registrar movimiento");
}

function renderGoals() {
  return pageTitle("goals") + emptyState("Cargando objetivos", "Un momento mientras se cargan tus metas.", "new-goal", "Crear objetivo");
}

function renderWeekly() {
  return pageTitle("weekly") + emptyState("Cargando planificador", "Un momento mientras se prepara tu semana.", "new-task", "Añadir tarea");
}

function renderHabits() {
  return pageTitle("habits") + emptyState("Cargando hábitos", "Un momento mientras se prepara tu calendario.", "new-habit", "Crear hábito");
}

function renderReviews() {
  const reviews = [...state.reviews].sort((a, b) => String(b.month).localeCompare(String(a.month)));
  const list = reviews.length
    ? '<div class="grid grid-2">' + reviews.map(r =>
        '<article class="review-card spotlight-surface">' +
          '<div class="card-title-row"><h3>' + escapeHTML(monthText(r.month)) + '</h3><span class="review-score">' + (r.score || "—") + '/10</span></div>' +
          '<p><strong>Logros:</strong> ' + escapeHTML(r.wins || "Sin registrar") + '</p>' +
          '<p><strong>Aprendizajes:</strong> ' + escapeHTML(r.lessons || "Sin registrar") + '</p>' +
          '<p><strong>Voy a ajustar:</strong> ' + escapeHTML(r.change || "Sin registrar") + '</p>' +
          '<div class="inline-actions mt-12">' +
            '<button type="button" class="edit-btn" data-action="edit-review" data-id="' + r.id + '">Editar</button>' +
            '<button type="button" class="delete-btn" data-delete-review="' + r.id + '">Eliminar revisión</button>' +
          '</div>' +
        '</article>'
      ).join("") + '</div>'
    : emptyState("Tu primera revisión está pendiente", "Al terminar cada mes, dedica unos minutos a reconocer tus avances.", "new-review", "Crear revisión mensual");
  return pageTitle("reviews") +
    '<div class="card"><div class="card-title-row"><div>' + cardTitle("Revisar también es avanzar", "CIERRE Y APRENDIZAJE") + '</div><button type="button" class="btn" data-action="new-review">' + icon("plus") + ' Nueva revisión</button></div><p class="serif" style="font-size:22px;line-height:1.48;margin:0;max-width:740px">«No midas el mes solo por lo que lograste. Mídelo también por lo que aprendiste y por cómo elegiste continuar.»</p></div>' +
    '<div class="section-space">' + list + '</div>';
}

function renderCommitment() {
  const text = state.commitment || "Me comprometo a cuidar mis decisiones incluso en los días difíciles. No necesito hacerlo perfecto; necesito volver a lo importante, aprender de mis errores y seguir avanzando con paciencia y constancia.";
  return pageTitle("commitment") +
    '<div class="commitment-card"><div class="eyebrow">UNA PROMESA PARA LOS DÍAS DIFÍCILES</div><div class="commitment-quote">' + escapeHTML(text) + '</div><div class="commitment-caption">MI PALABRA · MI RESPONSABILIDAD · MI CAMINO</div></div>' +
    '<div class="card section-space">' + cardTitle("Escribe tu compromiso", "VUELVE AQUÍ CUANDO LO NECESITES") +
    '<form data-form="commitment">' + field("Mi promesa personal", "commitment", state.commitment, { type: "textarea", full: true, placeholder: "Escribe una declaración que te recuerde por qué empezaste..." }) +
    '<div class="field-actions"><button type="button" class="btn btn-secondary" data-action="print">Imprimir</button><button class="btn" type="submit">Guardar mi compromiso</button></div></form></div>';
}

function modal(title, content) {
  const old = $(".modal-backdrop:not(.confirm-backdrop)");
  if (old) old.remove();
  const node = document.createElement("div");
  node.className = "modal-backdrop";
  node.innerHTML = '<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>' + title + '</h2><button type="button" class="modal-close" data-action="close-modal" aria-label="Cerrar">×</button></div>' + content + '</section>';
  node.addEventListener("click", event => { if (event.target === node) node.remove(); });
  document.body.appendChild(node);
  const first = $("input:not([type=hidden]),textarea,select,button", node);
  if (first) first.focus();
}

function openModal(type, id = null) {
  if (type === "new-goal" || type === "edit-goal") {
    const g = type === "edit-goal" ? state.goals.find(x => x.id === id) : null;
    modal(g ? "Editar objetivo" : "Nuevo objetivo",
      '<form data-form="goal">' + (g ? '<input type="hidden" name="editId" value="' + escapeHTML(g.id) + '">' : "") +
      '<div class="form-grid">' +
        field("¿Qué quieres conseguir?", "title", g ? g.title : "", { full: true, required: true, placeholder: "Ej. Completar una certificación" }) +
        field("Área", "area", g ? g.area : "Personal", { type: "select", options: ["Personal", "Profesional", "Finanzas", "Formación", "Bienestar", "Familia", "Bomberos", "Proyecto"].map(x => ({ value: x, label: x })) }) +
        field("Trimestre", "quarter", g ? g.quarter : "Q1", { type: "select", options: ["Q1", "Q2", "Q3", "Q4"].map(x => ({ value: x, label: x })) }) +
        field("Fecha objetivo", "dueDate", g ? g.dueDate : "2027-03-31", { type: "date" }) +
        field("Progreso (%)", "progress", g ? g.progress : 0, { type: "number", min: 0, max: 100 }) +
        field("Descripción o resultado esperado", "description", g ? g.description : "", { type: "textarea", full: true }) +
      '</div>' + formActions(g ? "Actualizar objetivo" : "Guardar objetivo") + '</form>'
    );
  }
  if (type === "new-task" || type === "edit-task") {
    const t = type === "edit-task" ? state.tasks.find(x => x.id === id) : null;
    modal(t ? "Editar tarea" : "Nueva tarea",
      '<form data-form="task">' + (t ? '<input type="hidden" name="editId" value="' + escapeHTML(t.id) + '">' : "") +
      '<div class="form-grid">' +
        field("Tarea", "title", t ? t.title : "", { full: true, required: true, placeholder: "¿Cuál es el siguiente paso concreto?" }) +
        field("Fecha", "date", t ? t.date : today(), { type: "date", required: true }) +
        field("Hora", "time", t ? t.time : "", { type: "time" }) +
        field("Prioridad", "priority", t ? t.priority : "Media", { type: "select", options: ["Alta", "Media", "Baja"].map(x => ({ value: x, label: x })) }) +
        field("Relacionado con", "goalId", t ? t.goalId : "", { type: "select", options: [{ value: "", label: "Sin objetivo asociado" }].concat(state.goals.map(g => ({ value: g.id, label: g.title }))) }) +
      '</div>' + formActions(t ? "Actualizar tarea" : "Añadir a mi semana") + '</form>'
    );
  }
  if (type === "new-habit" || type === "edit-habit") {
    const h = type === "edit-habit" ? state.habits.find(x => x.id === id) : null;
    modal(h ? "Editar hábito" : "Nuevo hábito",
      '<form data-form="habit">' + (h ? '<input type="hidden" name="editId" value="' + escapeHTML(h.id) + '">' : "") +
      '<div class="form-grid">' +
        field("Nombre del hábito", "name", h ? h.name : "", { full: true, required: true, placeholder: "Ej. Leer 20 minutos" }) +
        field("Categoría", "category", h ? h.category : "Personal", { type: "select", options: ["Personal", "Salud", "Estudio", "Finanzas", "Trabajo", "Familia", "Desarrollo"].map(x => ({ value: x, label: x })) }) +
        field("Meta semanal (días)", "targetDays", h ? h.targetDays : 5, { type: "number", min: 1, max: 7 }) +
      '</div>' + formActions(h ? "Actualizar hábito" : "Crear hábito") + '</form>'
    );
  }
  if (type === "new-entry") {
    modal("Registrar movimiento",
      '<form data-form="entry"><div class="form-grid">' +
        field("Concepto", "description", "", { full: true, required: true, placeholder: "Ej. Sueldo, supermercado, ahorro..." }) +
        field("Tipo", "type", "expense", { type: "select", options: [{ value: "income", label: "Ingreso" }, { value: "expense", label: "Gasto" }, { value: "saving", label: "Ahorro" }] }) +
        field("Importe (S/)", "amount", "", { type: "number", min: 0, step: "0.01", required: true }) +
        field("Fecha", "date", today(), { type: "date", required: true }) +
      '</div>' + formActions("Guardar movimiento") + '</form>'
    );
  }
  if (type === "new-debt") {
    modal("Añadir deuda o compromiso",
      '<form data-form="debt"><div class="form-grid">' +
        field("Concepto", "name", "", { full: true, required: true, placeholder: "Ej. Tarjeta, préstamo..." }) +
        field("Importe pendiente (S/)", "amount", "", { type: "number", min: 0, step: "0.01", required: true }) +
        field("Nota", "note", "", { full: true, placeholder: "Fecha, cuota o detalle opcional" }) +
      '</div>' + formActions("Guardar deuda") + '</form>'
    );
  }
  if (type === "new-review" || type === "edit-review") {
    const r = type === "edit-review" ? state.reviews.find(x => x.id === id) : null;
    modal(r ? "Editar revisión mensual" : "Nueva revisión mensual",
      '<form data-form="review">' + (r ? '<input type="hidden" name="editId" value="' + escapeHTML(r.id) + '">' : "") +
      '<div class="form-grid">' +
        field("Mes revisado", "month", r ? r.month : today().slice(0, 7), { type: "month", required: true }) +
        field("¿Cómo calificas el mes? (1–10)", "score", r ? r.score : 7, { type: "number", min: 1, max: 10 }) +
        field("Mis logros", "wins", r ? r.wins : "", { type: "textarea", full: true, placeholder: "¿Qué salió bien? ¿Qué conseguiste?" }) +
        field("Mis aprendizajes", "lessons", r ? r.lessons : "", { type: "textarea", full: true, placeholder: "¿Qué aprendiste sobre ti y tu proceso?" }) +
        field("Qué voy a ajustar", "change", r ? r.change : "", { type: "textarea", full: true, placeholder: "¿Qué harás distinto el próximo mes?" }) +
      '</div>' + formActions(r ? "Actualizar revisión" : "Guardar revisión") + '</form>'
    );
  }
  if (type === "profile") {
    modal("Personaliza tu espacio",
      '<form data-form="profile"><div class="form-grid">' +
        field("Nombre o cómo quieres que te llame", "name", state.profile.name, { full: true, required: true }) +
        field("Año de planificación", "year", state.profile.year || 2027, { type: "number", min: 2026, max: 2035 }) +
        field("Tema visual", "theme", state.ui.theme || "auto", { type: "select", options: [{ value: "auto", label: "Automático (según sistema)" }, { value: "light", label: "Papel editorial (claro)" }, { value: "dark", label: "Noche editorial (oscuro)" }] }) +
        field("Activar sonidos sutiles al completar logros o finalizar el temporizador", "soundEnabled", state.ui.soundEnabled !== false, { type: "checkbox", full: true }) +
      '</div>' + formActions("Guardar perfil") + '</form>'
    );
  }
}

async function handleSubmit(form) {
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  let celebrateAfter = false;

  switch (form.dataset.form) {
    case "vision":
      ["description", "word", "oneThing", "lessons", "standards", "nonNegotiables"].forEach(k => state.vision[k] = data[k] || "");
      break;
    case "ideal":
      ["wake", "morning", "work", "afternoon", "evening", "notes"].forEach(k => state.idealDay[k] = data[k] || "");
      break;
    case "career":
      ["goal", "why", "today", "target", "tenYear"].forEach(k => state.career[k] = data[k] || "");
      ["Q1", "Q2", "Q3", "Q4"].forEach(q => state.career.quarters[q] = data["quarter-" + q] || "");
      break;
    case "finance-settings":
      ["goal", "why", "moneyFloor", "enough"].forEach(k => state.finances[k] = data[k] || "");
      state.finances.target = Math.max(0, Number(data.target) || 0);
      break;
    case "goal": {
      const progress = clamp(data.progress, 0, 100);
      if (data.editId) {
        const existing = state.goals.find(g => g.id === data.editId);
        if (existing) {
          const prev = Number(existing.progress) || 0;
          Object.assign(existing, {
            title: data.title.trim(), area: data.area, quarter: data.quarter,
            dueDate: data.dueDate, progress, description: data.description || ""
          });
          if (prev < 100 && progress >= 100) celebrateAfter = true;
        }
      } else {
        state.goals.push({
          id: uid(), title: data.title.trim(), area: data.area, quarter: data.quarter,
          dueDate: data.dueDate, progress, description: data.description || "",
          createdAt: new Date().toISOString()
        });
        if (progress >= 100) celebrateAfter = true;
      }
      break;
    }
    case "task":
      if (data.editId) {
        const existing = state.tasks.find(t => t.id === data.editId);
        if (existing) {
          Object.assign(existing, {
            title: data.title.trim(), date: data.date, time: data.time || "",
            priority: data.priority || "Media", goalId: data.goalId || ""
          });
        }
      } else {
        state.tasks.push({
          id: uid(), title: data.title.trim(), date: data.date, time: data.time || "",
          priority: data.priority || "Media", goalId: data.goalId || "", done: false
        });
      }
      break;
    case "habit":
      if (data.editId) {
        const existing = state.habits.find(h => h.id === data.editId);
        if (existing) {
          Object.assign(existing, {
            name: data.name.trim(), category: data.category || "Personal",
            targetDays: clamp(data.targetDays, 1, 7)
          });
        }
      } else {
        state.habits.push({
          id: uid(), name: data.name.trim(),
          category: data.category || "Personal", targetDays: clamp(data.targetDays, 1, 7)
        });
      }
      break;
    case "entry":
      state.finances.entries.push({
        id: uid(), description: data.description.trim(), type: data.type,
        amount: Math.abs(Number(data.amount) || 0), date: data.date, category: "Otros"
      });
      break;
    case "debt":
      state.finances.debts.push({
        id: uid(), name: data.name.trim(), amount: Math.abs(Number(data.amount) || 0), note: data.note || ""
      });
      break;
    case "review":
      if (data.editId) {
        const existing = state.reviews.find(r => r.id === data.editId);
        if (existing) {
          Object.assign(existing, {
            month: data.month, score: clamp(data.score, 1, 10),
            wins: data.wins || "", lessons: data.lessons || "", change: data.change || ""
          });
        }
      } else {
        state.reviews.push({
          id: uid(), month: data.month, score: clamp(data.score, 1, 10),
          wins: data.wins || "", lessons: data.lessons || "", change: data.change || ""
        });
      }
      break;
    case "commitment":
      state.commitment = data.commitment || "";
      break;
    case "profile":
      state.profile.name = data.name.trim();
      state.profile.year = Number(data.year) || 2027;
      state.ui.theme = data.theme || "auto";
      state.ui.soundEnabled = formData.has("soundEnabled");
      applyTheme();
      break;
    default:
      return;
  }

  await LocalFirstStore.save(state);
  const backdrop = $(".modal-backdrop:not(.confirm-backdrop)");
  if (backdrop) backdrop.remove();
  renderShell();
  setSaveState("Guardado en este dispositivo", false);
  toast(celebrateAfter ? "¡Objetivo completado al 100%! Excelente trabajo." : "Cambios guardados.");
  if (celebrateAfter) window.VisionBoard.celebrate?.();
}

function deleteById(list, id) {
  const index = list.findIndex(item => item.id === id);
  if (index >= 0) list.splice(index, 1);
}

function shiftMonth(delta) {
  const parts = (state.ui.habitMonth || "2027-01").split("-").map(Number);
  const d = new Date(parts[0], parts[1] - 1 + delta, 1);
  state.ui.habitMonth = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  renderShell();
}

async function compressImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("El archivo no es una imagen.");
  const image = await createImageBitmap(file);
  const max = 1200;
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  if (image.close) image.close();
  return { data: canvas.toDataURL("image/jpeg", 0.78), width: canvas.width, height: canvas.height };
}

async function addImages(files) {
  for (const file of Array.from(files).slice(0, 8)) {
    try {
      const compressed = await compressImage(file);
      state.vision.images.push({
        id: uid(), name: file.name, data: compressed.data,
        width: compressed.width, height: compressed.height,
        caption: "", category: "Inspiración", order: state.vision.images.length
      });
    } catch (error) {
      toast(error.message || "No se pudo cargar una imagen.", true);
    }
  }
  await LocalFirstStore.save(state);
  renderShell();
  toast("Imágenes añadidas a tu visión.");
}

function exportBackup() {
  const backup = {
    app: "Vision Board 2027",
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: state
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "visionboard2027-respaldo-" + today() + ".json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Respaldo JSON descargado.");
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(reader.result);
      const incoming = parsed.data || parsed;
      if (!incoming || typeof incoming !== "object" || (!incoming.profile && !incoming.vision && !incoming.goals)) {
        throw new Error("El archivo no parece ser un respaldo válido de Vision Board.");
      }
      const ok = await confirmDialog({
        title: "Restaurar respaldo",
        message: "La importación reemplazará los datos actuales de este navegador con los del archivo seleccionado. ¿Deseas continuar?",
        confirmLabel: "Sí, importar respaldo",
        danger: true
      });
      if (!ok) return;
      const restored = normalize(incoming);
      Object.keys(state).forEach(k => delete state[k]);
      Object.assign(state, restored);
      applyTheme();
      await LocalFirstStore.save(state);
      renderShell();
      toast("Respaldo importado correctamente.");
    } catch (error) {
      toast(error.message || "No se pudo importar el archivo.", true);
    }
  };
  reader.readAsText(file);
}

function toggleTask(id, sourceEl = null) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  const completed = task.done;
  const rect = sourceEl?.getBoundingClientRect?.();
  queueSave();
  renderShell();
  if (completed) {
    toast("Tarea completada.");
    window.VisionBoard.celebrate?.(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null, true);
  }
}

async function handleClick(event) {
  const page = event.target.closest("[data-page]");
  if (page) {
    navigate(page.dataset.page);
    return;
  }
  const button = event.target.closest("[data-action]");
  if (button) {
    const action = button.dataset.action;
    if (action === "close-modal") { $(".modal-backdrop:not(.confirm-backdrop)")?.remove(); return; }
    if (action === "toggle-sidebar") { state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed; queueSave(); renderShell(); return; }
    if (action === "toggle-theme") { toggleTheme(); return; }
    if (action === "command-palette") { window.VisionBoardCommand?.open?.(); return; }
    if (action === "toggle-focus") { window.VisionBoardFocus?.toggle?.(); return; }
    if (action === "open-guide") {
      if (typeof window.VisionBoardExtensions?.openGuide === "function") {
        window.VisionBoardExtensions.openGuide(0);
      } else {
        navigate("vision");
      }
      return;
    }
    if (action === "export") { exportBackup(); return; }
    if (action === "print") { window.print(); return; }
    if (action === "import") { $("#backup-input")?.click(); return; }
    if (action === "open-vision-board") { openVisionBoardFullscreen(); return; }
    if (action === "close-vision-board") { $(".vision-board-fullscreen")?.remove(); return; }
    if (action === "preview-vision-image") { showVisionPhoto(button.dataset.imageId); return; }
    if (action === "close-vision-photo") { $(".vision-image-viewer")?.remove(); return; }
    if (action === "pick-vision-images") { $("#vision-image")?.click(); return; }
    if (action === "profile") { openModal("profile"); return; }
    if (action === "edit-vision") { document.querySelector("[data-vision-declaration]")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (action.startsWith("new-") || action.startsWith("edit-")) { openModal(action, button.dataset.id || null); return; }
  }

  const taskToggle = event.target.closest("[data-toggle-task]");
  if (taskToggle) { toggleTask(taskToggle.dataset.toggleTask, taskToggle); return; }

  const habitCell = event.target.closest("[data-habit-day]");
  if (habitCell) {
    const id = habitCell.dataset.habitDay;
    const date = habitCell.dataset.date;
    const entries = state.habitLogs[date] || [];
    const willActivate = !entries.includes(id);
    const rect = habitCell.getBoundingClientRect();
    state.habitLogs[date] = willActivate ? entries.concat(id) : entries.filter(x => x !== id);
    queueSave();
    renderShell();
    if (willActivate) window.VisionBoard.celebrate?.({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, true);
    return;
  }

  const shift = event.target.closest("[data-month-shift]");
  if (shift) { shiftMonth(Number(shift.dataset.monthShift)); return; }

  const week = event.target.closest("[data-week-shift]");
  if (week) {
    state.ui.weekOffset = week.dataset.weekShift === "reset"
      ? 0
      : clamp(Number(state.ui.weekOffset) + Number(week.dataset.weekShift), -52, 52);
    queueSave();
    renderShell();
    return;
  }

  const removeImage = event.target.closest("[data-remove-image]");
  if (removeImage) {
    deleteById(state.vision.images, removeImage.dataset.removeImage);
    queueSave();
    renderShell();
    return;
  }

  const delGoal = event.target.closest("[data-delete-goal]");
  if (delGoal) {
    const ok = await confirmDialog({
      title: "Eliminar objetivo",
      message: "¿Seguro que deseas eliminar este objetivo y su seguimiento?",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.goals, delGoal.dataset.deleteGoal); queueSave(); renderShell(); toast("Objetivo eliminado."); }
    return;
  }

  const delTask = event.target.closest("[data-delete-task]");
  if (delTask) {
    const ok = await confirmDialog({
      title: "Eliminar tarea",
      message: "¿Deseas quitar esta tarea de tu planificador?",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.tasks, delTask.dataset.deleteTask); queueSave(); renderShell(); toast("Tarea eliminada."); }
    return;
  }

  const delHabit = event.target.closest("[data-delete-habit]");
  if (delHabit) {
    const ok = await confirmDialog({
      title: "Eliminar hábito",
      message: "¿Eliminar este hábito? Sus marcas históricas se conservarán en el respaldo.",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.habits, delHabit.dataset.deleteHabit); queueSave(); renderShell(); toast("Hábito eliminado."); }
    return;
  }

  const delEntry = event.target.closest("[data-delete-entry]");
  if (delEntry) {
    const ok = await confirmDialog({
      title: "Eliminar movimiento",
      message: "¿Deseas eliminar este registro financiero?",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.finances.entries, delEntry.dataset.deleteEntry); queueSave(); renderShell(); toast("Movimiento eliminado."); }
    return;
  }

  const delDebt = event.target.closest("[data-delete-debt]");
  if (delDebt) {
    const ok = await confirmDialog({
      title: "Eliminar deuda",
      message: "¿Deseas eliminar este compromiso financiero?",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.finances.debts, delDebt.dataset.deleteDebt); queueSave(); renderShell(); toast("Deuda eliminada."); }
    return;
  }

  const delReview = event.target.closest("[data-delete-review]");
  if (delReview) {
    const ok = await confirmDialog({
      title: "Eliminar revisión",
      message: "¿Deseas eliminar esta revisión mensual?",
      confirmLabel: "Eliminar"
    });
    if (ok) { deleteById(state.reviews, delReview.dataset.deleteReview); queueSave(); renderShell(); toast("Revisión eliminada."); }
    return;
  }
}

function handleProgress(event) {
  const input = event.target.closest("[data-goal-progress]");
  if (!input) return;
  const goal = state.goals.find(g => g.id === input.dataset.goalProgress);
  if (!goal) return;
  const prev = Number(goal.progress) || 0;
  goal.progress = clamp(input.value, 0, 100);
  queueSave();
  renderShell();
  if (prev < 100 && goal.progress >= 100) {
    toast("¡Objetivo completado al 100%!");
    window.VisionBoard.celebrate?.();
  }
}

// API pública usada por features.js y pro-enhancements.js
window.VisionBoard = {
  version: APP_VERSION,
  getState: () => state,
  save: async () => {
    const ok = await LocalFirstStore.save(state);
    setSaveState(ok ? "Guardado en este dispositivo" : "No se pudo guardar", false);
    return ok;
  },
  queueSave,
  render: renderShell,
  navigate,
  openModal,
  confirmDialog,
  applyTheme,
  toggleTheme,
  resolveTheme,
  celebrate: null, // Se asigna desde pro-enhancements.js
  toast,
  uid,
  today,
  localISO,
  dateText,
  monthText,
  money,
  escapeHTML,
  icon,
  field,
  formActions,
  cardTitle,
  metricCard,
  progressBar,
  emptyState,
  weekDates,
  reflowVisionBoards,
  financeTotals,
  averageGoalProgress,
  exportBackup,
  getNav: () => NAV
};

function setupEvents() {
  document.addEventListener("load", event => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.matches(".vision-image-open img")) {
      rememberVisionImageDimensions(image);
    }
  }, true);

  window.addEventListener("resize", reflowVisionBoards, { passive: true });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if ($(".confirm-backdrop")) return;
      document.querySelector(".vision-image-viewer")?.remove();
      document.querySelector(".vision-board-fullscreen")?.remove();
      document.querySelector(".modal-backdrop:not(.confirm-backdrop)")?.remove();
    }
  });

  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) {
      mq.addEventListener("change", () => {
        if ((state.ui.theme || "auto") === "auto") {
          applyTheme();
          renderShell();
        }
      });
    }
  }

  document.addEventListener("click", handleClick);
  document.addEventListener("submit", event => {
    const form = event.target.closest("form[data-form]");
    if (form) { event.preventDefault(); handleSubmit(form); }
  });
  document.addEventListener("change", event => {
    if (event.target.id === "vision-image" && event.target.files.length) addImages(event.target.files);
    if (event.target.id === "backup-input" && event.target.files[0]) {
      importBackup(event.target.files[0]);
      event.target.value = "";
    }
  });
  document.addEventListener("change", handleProgress);
  document.addEventListener("input", event => {
    if (event.target.matches("[data-goal-progress]")) {
      const goal = state.goals.find(g => g.id === event.target.dataset.goalProgress);
      if (goal) goal.progress = clamp(event.target.value, 0, 100);
    }
  });
}

function injectUtilityInput() {
  if ($("#backup-input")) return;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.id = "backup-input";
  input.hidden = true;
  document.body.appendChild(input);
}

async function boot() {
  applyTheme();
  setupEvents();
  await LocalFirstStore.init();
  const loaded = await LocalFirstStore.load();
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, loaded);
  state.version = APP_VERSION;
  applyTheme();

  // Permite abrir módulos desde accesos directos PWA (#vision, #goals, etc.)
  const hashPage = (location.hash || "").replace("#", "").trim();
  if (hashPage) state.ui.page = hashPage;
  if (!state.ui.page) state.ui.page = "inicio";

  renderShell();
  injectUtilityInput();
  setSaveState("Guardado en este dispositivo", false);

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker no disponible:", error));
  }
  console.info("Vision Board 2027 v" + APP_VERSION + " listo. Almacenamiento:", LocalFirstStore.getMode());
}

boot().catch(error => {
  console.error(error);
  $("#app").innerHTML = '<div class="boot-screen"><div class="boot-brand">Vision Board <span>2027</span></div><p class="boot-caption">No se pudo iniciar la aplicación. Recarga la página.</p></div>';
});
})();