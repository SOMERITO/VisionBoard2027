(() => {
"use strict";

/* ==========================================================================
   Vision Board 2027 · Módulos Extendidos y Arquitectura Cloud (v3.0.0)
   Unifica Finanzas 2.0, Objetivos, Planificador Semanal, Mi Visión,
   Tutorial Interactivo, Bienestar, Aprendizaje, Diario, Viajes y Nube.
   ========================================================================== */

const api = window.VisionBoard;
if (!api) {
  console.error("El núcleo VisionBoard no está disponible.");
  return;
}

const ext = window.VisionBoardExtensions = {
  navItems: [],
  pageInfo: {},
  renderers: {},
  openGuide: step => openVisionGuide(step)
};
ext.pageInfo.more = ["NAVEGACIÓN", "Todos tus espacios.", "Abre cualquier módulo desde esta pantalla."];

const $ = (s, r = document) => r.querySelector(s);
const esc = api.escapeHTML;
const uid = api.uid;
const today = api.today;
const localISO = api.localISO;
const dateText = api.dateText;
const monthText = api.monthText;
const money = api.money;
const icon = api.icon;
const field = api.field;
const formActions = api.formActions;
const cardTitle = api.cardTitle;
const metricCard = api.metricCard;
const emptyState = api.emptyState;
const toast = api.toast;
const safeUrl = value => /^https?:\/\//i.test(String(value || "")) ? esc(value) : "#";

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const CATEGORIES = ["Vivienda", "Alimentación", "Transporte", "Salud", "Educación", "Ocio", "Servicios", "Compras", "Familia", "Otros"];
const VISION_CATEGORIES = ["Inspiración", "Salud", "Bienestar", "Finanzas", "Carrera", "Estudio", "Familia", "Viajes", "Personal"];

const DEFAULTS = {
  budgets: [],
  subscriptions: [],
  goalDetails: {},
  calendar: [],
  courses: [],
  studySessions: [],
  activities: [],
  sleepLogs: [],
  journal: [],
  trips: [],
  milestones: [],
  habitReasons: {},
  habitRewards: {},
  habitSkipNotes: {},
  notifications: { enabled: false },
  visionBoard: { quotes: [] },
  cloudMeta: {}
};

const state = api.getState();
function data() {
  state.extensions = state.extensions || {};
  Object.keys(DEFAULTS).forEach(k => {
    if (state.extensions[k] === undefined) {
      state.extensions[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
    }
  });
  return state.extensions;
}
data();

function save() { api.queueSave(); }
function refresh() { api.render(); }

function addNav(id, label, ico, group) {
  ext.navItems.push({ id, label, icon: ico || "grid", group: group || "TU VIDA EN EQUILIBRIO" });
  ext.pageInfo[id] = [group || "TU VIDA EN EQUILIBRIO", label + ".", "Organiza esta parte de tu vida con intención y seguimiento."];
}

[
  ["calendar", "Calendario", "calendar"],
  ["learning", "Aprendizaje", "book"],
  ["wellness", "Bienestar", "sun"],
  ["journal", "Diario personal", "feather"],
  ["travel", "Viajes y experiencias", "image"],
  ["milestones", "Hitos y logros", "target"],
  ["evolution", "Mi evolución", "trend"],
  ["sync", "Cuenta y sincronización", "cloud"],
  ["notifications", "Recordatorios", "check"]
].forEach(x => addNav(x[0], x[1], x[2]));

function pageHead(kicker, title, desc) {
  return '<div class="page-head"><div><div class="eyebrow">' + kicker + '</div><h1 class="page-title">' + title + '</h1><p class="page-description">' + desc + '</p></div><div class="date-label">' + new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()) + '</div></div>';
}

function extModal(title, body) {
  const old = $(".modal-backdrop:not(.confirm-backdrop)");
  if (old) old.remove();
  const n = document.createElement("div");
  n.className = "modal-backdrop";
  n.innerHTML = '<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>' + title + '</h2><button type="button" class="modal-close" data-ext-action="close" aria-label="Cerrar">×</button></div>' + body + '</section>';
  n.addEventListener("click", e => { if (e.target === n) n.remove(); });
  document.body.appendChild(n);
  const first = $("input:not([type=hidden]),textarea,select,button", n);
  if (first) first.focus();
}

function options(items, current) {
  return items.map(x => '<option value="' + esc(x.value) + '" ' + (String(current) === String(x.value) ? "selected" : "") + '>' + esc(x.label) + '</option>').join("");
}

function selectField(label, name, current, items) {
  return '<div class="field"><label for="' + name + '">' + label + '</label><select id="' + name + '" name="' + name + '">' + options(items, current) + '</select></div>';
}

function extForm(label, fields, submitLabel = "Guardar", extra = "") {
  return '<form data-ext-form="' + label + '">' + extra + '<div class="form-grid">' + fields + '</div>' + formActions(submitLabel) + '</form>';
}

function emptyStateExt(title, copy, action, label) {
  return '<div class="empty"><strong>' + title + '</strong>' + copy + '<div class="mt-12"><button type="button" class="btn btn-secondary btn-small" data-ext-action="' + action + '">' + label + '</button></div></div>';
}

function progress(value, tone = "") {
  return '<div class="progress ' + tone + '"><span style="width:' + Math.max(0, Math.min(100, Number(value) || 0)) + '%"></span></div>';
}

function pct(a, b) {
  return b ? Math.round(a / b * 100) : 0;
}

function monthKey(date) {
  return String(date || today()).slice(0, 7);
}

function currentMonth() {
  return state.ui.extMonth || monthKey(today());
}

function setMonth(value) {
  state.ui.extMonth = value;
  save();
  refresh();
}

function currencyField(label, name, value) {
  return field(label, name, value, { type: "number", min: 0, step: "0.01" });
}

function formDate(name, value) {
  return field("Fecha", name, value || today(), { type: "date" });
}

/* ==========================================================================
   Arquitectura Cloud Unificada (Listo para Firebase y compatible con Supabase)
   ========================================================================== */
const CLOUD_PROVIDERS = {};
window.VisionBoardCloud = {
  registerProvider(name, adapter) {
    if (!name || !adapter) return;
    CLOUD_PROVIDERS[name] = adapter;
    console.info("Proveedor en la nube registrado:", name);
  },
  listProviders() {
    return Object.keys(CLOUD_PROVIDERS);
  },
  getProvider(name) {
    return CLOUD_PROVIDERS[name] || null;
  },
  getActiveProvider() {
    const pref = localStorage.getItem("visionboard_cloud_provider") || "local";
    return pref === "local" ? null : (CLOUD_PROVIDERS[pref] || null);
  },
  async push(currentState) {
    const provider = this.getActiveProvider();
    if (!provider || typeof provider.push !== "function") {
      throw new Error("No hay un proveedor de nube activo conectado todavía.");
    }
    return provider.push(currentState || state);
  },
  async pull() {
    const provider = this.getActiveProvider();
    if (!provider || typeof provider.pull !== "function") {
      throw new Error("No hay un proveedor de nube activo conectado todavía.");
    }
    return provider.pull();
  }
};

function readFirebaseConfig() {
  try { return JSON.parse(localStorage.getItem("visionboard_firebase_config") || "{}"); } catch (e) { return {}; }
}

function readCloudConfig() {
  try { return JSON.parse(localStorage.getItem("visionboard_cloud_config") || "{}"); } catch (e) { return {}; }
}

function readSession() {
  try { return JSON.parse(localStorage.getItem("visionboard_cloud_session") || "null"); } catch (e) { return null; }
}

/* ==========================================================================
   Modales de Creación y Edición
   ========================================================================== */
function openAddTransaction(editId = null) {
  const item = editId ? state.finances.entries.find(e => e.id === editId) : null;
  extModal(item ? "Editar movimiento" : "Nuevo movimiento", extForm("transaction",
    field("Concepto", "description", item ? item.description : "", { full: true, required: true, placeholder: "Ej. Supermercado, sueldo, transporte" }) +
    selectField("Tipo", "type", item ? item.type : "expense", [{ value: "income", label: "Ingreso" }, { value: "expense", label: "Gasto" }, { value: "saving", label: "Ahorro" }]) +
    selectField("Categoría", "category", item ? (item.category || "Otros") : "Otros", CATEGORIES.map(x => ({ value: x, label: x }))) +
    currencyField("Importe (S/)", "amount", item ? item.amount : "") +
    formDate("date", item ? item.date : today()) +
    field("Nota", "note", item ? item.note : "", { placeholder: "Detalle opcional" }),
    item ? "Actualizar movimiento" : "Guardar movimiento",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openBudget() {
  extModal("Nuevo presupuesto", extForm("budget",
    selectField("Categoría", "category", "Alimentación", CATEGORIES.map(x => ({ value: x, label: x }))) +
    currencyField("Límite mensual (S/)", "limit", "") +
    field("Mes", "month", currentMonth(), { type: "month" }),
    "Guardar presupuesto"
  ));
}

function openDebt(editId = null) {
  const item = editId ? state.finances.debts.find(b => b.id === editId) : null;
  extModal(item ? "Editar deuda o compromiso" : "Añadir deuda o compromiso", extForm("debt",
    field("Concepto", "name", item ? item.name : "", { full: true, required: true, placeholder: "Ej. Tarjeta, préstamo o compra en cuotas" }) +
    currencyField("Importe pendiente (S/)", "amount", item ? item.amount : "") +
    field("Nota", "note", item ? item.note : "", { full: true, placeholder: "Fecha de vencimiento o detalle opcional" }),
    item ? "Actualizar deuda" : "Guardar deuda",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openSubscription(editId = null) {
  const item = editId ? data().subscriptions.find(s => s.id === editId) : null;
  extModal(item ? "Editar suscripción" : "Nueva suscripción", extForm("subscription",
    field("Nombre del servicio", "name", item ? item.name : "", { full: true, required: true, placeholder: "Ej. Internet, streaming, gimnasio" }) +
    currencyField("Importe (S/)", "amount", item ? item.amount : "") +
    selectField("Frecuencia", "frequency", item ? item.frequency : "monthly", [
      { value: "weekly", label: "Semanal" },
      { value: "monthly", label: "Mensual" },
      { value: "quarterly", label: "Trimestral" },
      { value: "yearly", label: "Anual" }
    ]) +
    field("Próximo pago", "nextDate", item ? item.nextDate : today(), { type: "date" }) +
    selectField("Categoría", "category", item ? item.category : "Servicios", CATEGORIES.map(x => ({ value: x, label: x }))),
    item ? "Actualizar suscripción" : "Guardar suscripción",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openEvent() {
  extModal("Nuevo evento o bloque de tiempo", extForm("event",
    field("Nombre", "title", "", { full: true, required: true, placeholder: "Ej. Entrenamiento, cita, estudio..." }) +
    formDate("date", today()) +
    field("Hora de inicio", "start", "08:00", { type: "time" }) +
    field("Hora de fin", "end", "09:00", { type: "time" }) +
    selectField("Tipo", "type", "personal", [
      { value: "personal", label: "Personal" },
      { value: "work", label: "Trabajo" },
      { value: "study", label: "Estudio" },
      { value: "health", label: "Bienestar" },
      { value: "family", label: "Familia" },
      { value: "other", label: "Otro" }
    ]) +
    selectField("Prioridad", "priority", "Media", [{ value: "Alta", label: "Alta" }, { value: "Media", label: "Media" }, { value: "Baja", label: "Baja" }]) +
    field("Nota", "note", "", { full: true, placeholder: "Detalle opcional" }),
    "Guardar bloque"
  ));
}

function openCourse(editId = null) {
  const item = editId ? data().courses.find(c => c.id === editId) : null;
  extModal(item ? "Editar curso o habilidad" : "Añadir curso o habilidad", extForm("course",
    field("Nombre", "name", item ? item.name : "", { full: true, required: true, placeholder: "Ej. Excel avanzado" }) +
    field("Plataforma o institución", "provider", item ? item.provider : "", { placeholder: "Dónde lo estudias" }) +
    field("Fecha objetivo", "dueDate", item ? item.dueDate : "", { type: "date" }) +
    field("Horas estimadas", "hours", item ? item.hours : 0, { type: "number", min: 0, step: 1 }) +
    field("Progreso (%)", "progress", item ? item.progress : 0, { type: "number", min: 0, max: 100 }) +
    field("Notas", "notes", item ? item.notes : "", { type: "textarea", full: true }),
    item ? "Actualizar curso" : "Guardar curso",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openStudySession() {
  extModal("Registrar sesión de estudio", extForm("study",
    selectField("Curso", "courseId", data().courses[0]?.id || "", [{ value: "", label: "Estudio libre" }].concat(data().courses.map(c => ({ value: c.id, label: c.name })))) +
    formDate("date", today()) +
    field("Duración (minutos)", "minutes", 30, { type: "number", min: 1 }) +
    field("Tema trabajado", "topic", "", { placeholder: "Tema o unidad" }) +
    field("Aprendizaje clave", "lesson", "", { type: "textarea", full: true }),
    "Registrar sesión"
  ));
}

function openActivity() {
  extModal("Registrar actividad", extForm("activity",
    selectField("Tipo", "type", "exercise", [
      { value: "exercise", label: "Ejercicio" },
      { value: "walk", label: "Caminata" },
      { value: "mobility", label: "Movilidad" },
      { value: "meditation", label: "Meditación" },
      { value: "other", label: "Otro" }
    ]) +
    formDate("date", today()) +
    field("Duración (minutos)", "minutes", 30, { type: "number", min: 1 }) +
    field("Detalle", "note", "", { full: true, placeholder: "Cómo te fue, distancia, intensidad..." }),
    "Guardar actividad"
  ));
}

function openSleep() {
  extModal("Registrar descanso", extForm("sleep",
    formDate("date", today()) +
    field("Horas dormidas", "hours", 7, { type: "number", min: 0, max: 24, step: 0.25 }) +
    selectField("Calidad percibida", "quality", "Buena", ["Muy buena", "Buena", "Regular", "Mala"].map(x => ({ value: x, label: x }))) +
    field("Nota", "note", "", { full: true, placeholder: "Observaciones opcionales" }),
    "Guardar descanso"
  ));
}

function openJournal(editId = null) {
  const item = editId ? data().journal.find(j => j.id === editId) : null;
  extModal(item ? "Editar entrada del diario" : "Nueva entrada del diario", extForm("journal",
    formDate("date", item ? item.date : today()) +
    selectField("¿Cómo te sentiste?", "mood", item ? item.mood : "Bien", ["Muy bien", "Bien", "Neutral", "Estresado", "Triste", "Agradecido", "Motivado"].map(x => ({ value: x, label: x }))) +
    field("Título", "title", item ? item.title : "", { full: true, placeholder: "Un título para este momento" }) +
    field("Tu reflexión", "body", item ? item.body : "", { type: "textarea", full: true, required: true, placeholder: "Escribe libremente..." }) +
    field("Algo por lo que agradezco", "gratitude", item ? item.gratitude : "", { type: "textarea", full: true }),
    item ? "Actualizar entrada" : "Guardar entrada",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openTrip(editId = null) {
  const item = editId ? data().trips.find(t => t.id === editId) : null;
  extModal(item ? "Editar viaje o experiencia" : "Añadir viaje o experiencia", extForm("trip",
    field("Destino o experiencia", "destination", item ? item.destination : "", { full: true, required: true, placeholder: "Ej. Cusco, aprender buceo..." }) +
    field("Fecha de inicio", "startDate", item ? item.startDate : "", { type: "date" }) +
    field("Fecha de fin", "endDate", item ? item.endDate : "", { type: "date" }) +
    currencyField("Presupuesto estimado (S/)", "budget", item ? item.budget : "") +
    selectField("Estado", "status", item ? item.status : "wishlist", [{ value: "wishlist", label: "Algún día" }, { value: "planned", label: "Planificado" }, { value: "done", label: "Realizado" }]) +
    field("Notas", "notes", item ? item.notes : "", { type: "textarea", full: true }),
    item ? "Actualizar experiencia" : "Guardar experiencia",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openMilestone(editId = null) {
  const item = editId ? data().milestones.find(m => m.id === editId) : null;
  extModal(item ? "Editar hito" : "Registrar un hito", extForm("milestone",
    field("Logro o acontecimiento", "title", item ? item.title : "", { full: true, required: true, placeholder: "Ej. Terminé una certificación" }) +
    formDate("date", item ? item.date : today()) +
    selectField("Área", "area", item ? item.area : "Personal", ["Personal", "Profesional", "Finanzas", "Formación", "Bienestar", "Familia", "Viajes", "Bomberos", "Otros"].map(x => ({ value: x, label: x }))) +
    field("¿Por qué es importante?", "description", item ? item.description : "", { type: "textarea", full: true }),
    item ? "Actualizar hito" : "Guardar hito",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openEditImage(id) {
  const item = (state.vision.images || []).find(img => img.id === id);
  if (!item) return;
  const catOptions = Array.from(new Set(VISION_CATEGORIES.concat(item.category ? [item.category] : [])));
  extModal("Editar fotografía del tablero", extForm("edit-image",
    field("Leyenda visible en la foto", "caption", item.caption || "", { full: true, placeholder: "Ej. Viaje a Cusco en familia" }) +
    selectField("Categoría", "category", item.category || "Inspiración", catOptions.map(x => ({ value: x, label: x }))) +
    field("O escribe una categoría personalizada", "customCategory", "", { placeholder: "Opcional" }),
    "Guardar cambios",
    '<input type="hidden" name="imageId" value="' + esc(item.id) + '">'
  ));
}

function openQuoteModal(editId = null) {
  const item = editId ? (data().visionBoard.quotes || []).find(q => q.id === editId) : null;
  extModal(item ? "Editar frase del tablero" : "Añadir frase al tablero", extForm("quote",
    field("Frase", "text", item ? item.text : "", { type: "textarea", full: true, required: true, placeholder: "Una frase que te recuerde tu dirección" }) +
    selectField("Categoría", "category", item ? item.category : "Personal", ["Personal", "Trabajo", "Finanzas", "Bienestar", "Familia", "Experiencias"].map(x => ({ value: x, label: x }))),
    item ? "Actualizar frase" : "Añadir frase",
    item ? '<input type="hidden" name="editId" value="' + esc(item.id) + '">' : ""
  ));
}

function openHabitObstacleModal(habitId, date) {
  const habit = state.habits.find(h => h.id === habitId);
  const current = data().habitReasons[date + "|" + habitId] || "";
  extModal("Registrar obstáculo del día", extForm("habit-obstacle",
    field("¿Qué dificultó cumplir «" + esc(habit?.name || "este hábito") + "»?", "reason", current, {
      type: "textarea", full: true, placeholder: "Ej. Falta de sueño, viaje, agenda sobrecargada... Identificar el patrón te ayudará a ajustarlo."
    }),
    "Guardar nota",
    '<input type="hidden" name="habitId" value="' + esc(habitId) + '"><input type="hidden" name="date" value="' + esc(date) + '">'
  ));
}

/* ==========================================================================
   Finanzas 2.0 (con Norte Financiero, Meta Anual, Filtros y Edición)
   ========================================================================== */
function getMonthExpenses(month) {
  return state.finances.entries.filter(e => e.type === "expense" && String(e.date || "").startsWith(month));
}

function renderFinance() {
  const d = data();
  const f = state.finances;
  const month = currentMonth();
  const filter = state.ui.financeFilter || "all";
  const allTotals = api.financeTotals();
  const target = Number(f.target) || 0;
  const annualPct = target ? Math.min(100, Math.round(allTotals.savings / target * 100)) : 0;

  const monthEntries = f.entries.filter(e => String(e.date || "").startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const filteredEntries = filter === "all" ? monthEntries : monthEntries.filter(e => e.type === filter);
  const totals = { income: 0, expense: 0, saving: 0 };
  monthEntries.forEach(e => { if (totals[e.type] !== undefined) totals[e.type] += Number(e.amount) || 0; });

  const budgets = d.budgets.filter(b => b.month === month);
  const budgetHTML = budgets.length ? budgets.map(b => {
    const spent = getMonthExpenses(month).filter(e => (e.category || "Otros") === b.category).reduce((a, e) => a + Number(e.amount || 0), 0);
    const ratio = pct(spent, b.limit);
    const tone = spent > b.limit ? "danger" : ratio >= 85 ? "warn" : "";
    return '<div class="budget-row">' +
      '<div class="budget-row-head"><strong>' + esc(b.category) + '</strong><span>' + money(spent) + ' / ' + money(b.limit) + ' (' + ratio + '%)</span></div>' +
      progress(Math.min(100, ratio), tone) +
      '<div class="inline-actions mt-12">' +
        '<span class="small muted">' + (spent > b.limit ? "Superaste el límite por " + money(spent - b.limit) : "Disponible: " + money(b.limit - spent)) + '</span>' +
        '<button type="button" class="delete-btn right" data-ext-delete="budgets" data-id="' + b.id + '">Eliminar</button>' +
      '</div></div>';
  }).join("") : emptyStateExt("Aún no hay presupuestos", "Define límites por categoría para controlar tu gasto.", "new-budget", "Crear presupuesto");

  const subscriptions = d.subscriptions.length ? d.subscriptions.map(s =>
    '<div class="goal-row"><div><div class="goal-name">' + esc(s.name) + '</div><div class="goal-meta">' + esc(s.category) + ' · ' + ({ weekly: "Semanal", monthly: "Mensual", quarterly: "Trimestral", yearly: "Anual" }[s.frequency] || esc(s.frequency)) + ' · Próximo pago ' + dateText(s.nextDate) + '</div></div>' +
    '<div class="inline-actions"><strong>' + money(s.amount) + '</strong><button type="button" class="edit-btn" data-ext-action="edit-subscription" data-id="' + s.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="subscriptions" data-id="' + s.id + '">Eliminar</button></div></div>'
  ).join("") : emptyStateExt("Sin pagos recurrentes", "Registra servicios, membresías y suscripciones para recordar sus vencimientos.", "new-subscription", "Añadir suscripción");

  const rows = filteredEntries.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Movimiento</th><th>Categoría</th><th>Fecha</th><th>Tipo</th><th>Importe</th><th></th></tr></thead><tbody>' +
    filteredEntries.map(e =>
      '<tr><td>' + esc(e.description) + (e.note ? '<div class="small muted">' + esc(e.note) + '</div>' : "") + '</td>' +
      '<td>' + esc(e.category || "Otros") + '</td><td>' + dateText(e.date) + '</td>' +
      '<td><span class="pill ' + (e.type === "income" ? "green" : e.type === "expense" ? "red" : "gold") + '">' + ({ income: "Ingreso", expense: "Gasto", saving: "Ahorro" }[e.type] || e.type) + '</span></td>' +
      '<td class="' + (e.type === "income" ? "amount-positive" : e.type === "expense" ? "amount-negative" : "") + '">' + (e.type === "expense" ? "− " : "") + money(e.amount) + '</td>' +
      '<td class="nowrap"><button type="button" class="edit-btn" data-ext-action="edit-transaction" data-id="' + e.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="entries" data-id="' + e.id + '">Eliminar</button></td></tr>'
    ).join("") + '</tbody></table></div>'
    : emptyStateExt("Sin movimientos para mostrar", "Registra tus movimientos o cambia el filtro superior.", "new-transaction", "Registrar movimiento");

  const categories = CATEGORIES.map(cat => {
    const v = getMonthExpenses(month).filter(e => (e.category || "Otros") === cat).reduce((a, e) => a + Number(e.amount || 0), 0);
    return { cat, v };
  }).filter(x => x.v > 0).sort((a, b) => b.v - a.v);

  return pageHead("04 · FINANZAS 2.0", "Tu dinero con más claridad.", "Control mensual de ingresos, gastos, presupuestos, deudas, suscripciones y tu norte financiero anual.") +
    '<div class="ext-toolbar">' +
      '<div class="month-controls"><button type="button" data-ext-month="-1" aria-label="Mes anterior">' + icon("chevronLeft") + '</button><strong>' + esc(monthText(month)) + '</strong><button type="button" data-ext-month="1" aria-label="Mes siguiente">' + icon("chevronRight") + '</button></div>' +
      '<div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-ext-action="new-budget">' + icon("plus") + ' Presupuesto</button><button type="button" class="btn btn-small" data-ext-action="new-transaction">' + icon("plus") + ' Movimiento</button></div>' +
    '</div>' +
    '<div class="grid grid-4">' +
      metricCard("Ingresos", money(totals.income), "en " + monthText(month), "trend") +
      metricCard("Gastos", money(totals.expense), "en el mes seleccionado", "wallet") +
      metricCard("Ahorro del mes", money(totals.saving), "acumulado anual: " + money(allTotals.savings), "target") +
      metricCard("Balance del mes", money(totals.income - totals.expense - totals.saving), "ingresos − gastos − ahorro", "grid") +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Presupuestos por categoría", "CONTROL DE GASTO", '<button type="button" class="link-btn" data-ext-action="new-budget">Añadir →</button>') + budgetHTML + '</div>' +
      '<div class="card">' + cardTitle("¿A dónde se va el dinero?", "GASTOS POR CATEGORÍA") +
        (categories.length ? categories.map(c => '<div class="budget-row"><div class="budget-row-head"><strong>' + esc(c.cat) + '</strong><span>' + money(c.v) + ' · ' + pct(c.v, totals.expense) + '%</span></div>' + progress(pct(c.v, totals.expense), "gold") + '</div>').join("")
          : emptyState("Sin datos para graficar", "Añade gastos con categorías para visualizar su distribución.")) +
      '</div>' +
    '</div>' +
    '<div class="card section-space">' +
      cardTitle("Movimientos del mes", "REGISTRO FINANCIERO",
        '<div class="filter-pills">' +
          [["all", "Todos"], ["income", "Ingresos"], ["expense", "Gastos"], ["saving", "Ahorros"]].map(([val, lab]) =>
            '<button type="button" class="filter-pill ' + (filter === val ? "active" : "") + '" data-ext-finance-filter="' + val + '">' + lab + '</button>'
          ).join("") +
        '</div>'
      ) +
      '<div class="inline-actions mb-12"><button type="button" class="btn btn-small" data-ext-action="new-transaction">' + icon("plus") + ' Añadir movimiento</button><button type="button" class="btn btn-secondary btn-small" data-ext-action="new-debt">' + icon("plus") + ' Añadir deuda</button></div>' +
      rows +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Suscripciones y pagos", "GASTOS RECURRENTES", '<button type="button" class="link-btn" data-ext-action="new-subscription">Añadir →</button>') + subscriptions + '</div>' +
      '<div class="card">' + cardTitle("Deudas pendientes", "COMPROMISOS FINANCIEROS") +
        (f.debts.length ? f.debts.map(b =>
          '<div class="goal-row"><div><strong>' + esc(b.name) + '</strong><div class="goal-meta">' + esc(b.note || "Compromiso financiero") + '</div></div>' +
          '<div class="inline-actions"><strong>' + money(b.amount) + '</strong><button type="button" class="edit-btn" data-ext-action="edit-debt" data-id="' + b.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="debts" data-id="' + b.id + '">Eliminar</button></div></div>'
        ).join("") : emptyState("Sin deudas registradas", "Añade compromisos para seguir su saldo total.")) +
      '</div>' +
    '</div>' +
    '<div class="card section-space">' +
      cardTitle("Tu norte financiero y meta anual", "PROPÓSITO DEL DINERO", '<span class="pill gold">' + annualPct + '% de la meta anual</span>') +
      '<div class="progress-label"><span>Ahorro acumulado total: ' + money(allTotals.savings) + '</span><strong>Meta: ' + money(target) + '</strong></div>' +
      progress(annualPct, "gold") +
      '<p class="form-note mt-12">' + (target ? (allTotals.savings >= target ? "¡Alcanzaste tu meta anual de ahorro!" : "Te faltan " + money(target - allTotals.savings) + " para llegar a tu meta anual.") : "Define tu meta de ahorro anual debajo.") + '</p>' +
      '<div class="divider"></div>' +
      '<form data-form="finance-settings"><div class="form-grid">' +
        field("Mi objetivo financiero para 2027", "goal", f.goal, { type: "textarea", full: true, placeholder: "Ej. Crear un fondo de emergencia y ahorrar con tranquilidad..." }) +
        field("Por qué importa", "why", f.why, { type: "textarea", full: true, placeholder: "¿Qué libertad o calma me dará?" }) +
        field("Mi mínimo financiero", "moneyFloor", f.moneyFloor, { placeholder: "Ej. S/ 2,500 disponibles" }) +
        field("¿Cómo se ve tener suficiente?", "enough", f.enough, { placeholder: "Describe tu tranquilidad financiera" }) +
        field("Objetivo anual de ahorro (S/)", "target", f.target, { type: "number", min: 0, step: "0.01" }) +
      '</div>' + formActions("Guardar norte financiero") + '</form>' +
    '</div>';
}

/* ==========================================================================
   Mi Visión (con Filtros por Categoría, Editor sin prompt y Exportador PNG Pro)
   ========================================================================== */
function visionBoardMarkup(editable = true, filterCategory = "Todas") {
  const images = (state.vision.images || []).slice();
  const quotes = (data().visionBoard.quotes || []).slice();
  const items = images.concat(quotes)
    .filter(item => filterCategory === "Todas" || (item.category || "Inspiración") === filterCategory)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  const rotations = [-1.2, 1.1, -0.7, 1.4, -1, 0.8];

  return items.map((item, index) => {
    const rotation = rotations[index % rotations.length];
    const layout = '--board-order:' + index + ';--board-tilt:' + rotation + 'deg';
    if (Object.prototype.hasOwnProperty.call(item, "data")) {
      return '<article class="vision-tile collage-item" ' + (editable ? 'draggable="true" data-board-item="' + esc(item.id) + '"' : "") + ' data-image-width="' + (item.width || "") + '" data-image-height="' + (item.height || "") + '" style="' + layout + '">' +
        '<button type="button" class="vision-image-open" data-ext-action="preview-vision-image" data-id="' + esc(item.id) + '" aria-label="Ver fotografía completa"><img src="' + item.data + '" width="' + (item.width || "") + '" height="' + (item.height || "") + '" alt="' + esc(item.caption || item.category || "Fotografía de mi visión") + '"><span class="vision-image-hint">Ver fotografía completa</span></button>' +
        '<div class="vision-tile-caption">' + esc(item.caption || "") + '</div>' +
        (editable ? '<button type="button" class="size-toggle vision-category-toggle" data-ext-action="categorize-image" data-id="' + esc(item.id) + '">Editar</button><button type="button" class="photo-remove" data-ext-delete-image="' + esc(item.id) + '" aria-label="Eliminar fotografía">×</button>' : "") +
      '</article>';
    }
    return '<article class="vision-quote collage-item" ' + (editable ? 'draggable="true" data-board-quote="' + esc(item.id) + '"' : "") + ' style="' + layout + '">' +
      '<div class="vision-quote-cat">' + esc(item.category || "Mi visión") + '</div>' +
      '<p>' + esc(item.text) + '</p>' +
      (editable ? '<div class="vision-quote-actions"><button type="button" class="edit-btn" data-ext-action="edit-quote" data-id="' + esc(item.id) + '">Editar</button><button type="button" class="delete-btn" data-ext-delete-quote="' + esc(item.id) + '">Eliminar</button></div>' : "") +
    '</article>';
  }).join("");
}

function renderVision() {
  const v = state.vision;
  const d = data();
  const quotes = (d.visionBoard.quotes || []).slice();
  const images = (v.images || []).slice();
  const allItems = images.concat(quotes);
  const hasBoard = allItems.length > 0;
  const usedCats = Array.from(new Set(allItems.map(i => i.category || "Inspiración")));
  const activeFilter = usedCats.includes(state.ui.visionFilter) ? state.ui.visionFilter : "Todas";

  const boardAction = hasBoard
    ? '<div class="vision-board-actions">' +
        (images.length > 1 ? '<button type="button" class="vision-mix-button" data-ext-action="shuffle-vision-photos" aria-label="Mezclar fotografías">' + icon("shuffle") + '</button>' : "") +
        '<button type="button" class="btn btn-secondary btn-small vision-fullscreen-trigger" data-ext-action="open-full-board">' + icon("image") + ' Ver vision board completo</button>' +
      '</div>'
    : "";

  const filterBar = usedCats.length > 1
    ? '<div class="filter-pills mt-12">' +
        ["Todas"].concat(usedCats).map(cat =>
          '<button type="button" class="filter-pill ' + (activeFilter === cat ? "active" : "") + '" data-ext-vision-filter="' + esc(cat) + '">' + esc(cat) + '</button>'
        ).join("") +
      '</div>'
    : "";

  return pageHead("01 · DIRECCIÓN", "La vida que quieres construir.", "Tu tablero visual es tu espacio para adjuntar fotografías, guardar frases y representar la vida que quieres construir.") +
    '<div class="vision-guide-launch"><div class="vision-guide-launch-copy"><strong>¿No sabes por dónde empezar?</strong><span>Aprende a construir tu tablero y convertirlo en acciones reales.</span></div><button type="button" class="vision-guide-launch-button" data-ext-action="open-vision-guide">' + icon("book") + ' Tutorial paso a paso</button></div>' +
    '<div class="vision-upload-hero"><div class="vision-upload-copy"><div class="eyebrow">TU TABLERO VISUAL</div><h2>Empieza por tus fotografías.</h2><p>Sube imágenes desde tu celular, tablet o computadora. Puedes elegir varias a la vez, arrastrarlas aquí o pegarlas desde el portapapeles.</p><div class="vision-upload-count">' + images.length + ' ' + (images.length === 1 ? "fotografía añadida" : "fotografías añadidas") + ' · ' + quotes.length + ' ' + (quotes.length === 1 ? "frase" : "frases") + '</div></div><button type="button" class="btn vision-upload-button" data-ext-action="pick-vision-images">' + icon("image") + ' Adjuntar fotos</button></div>' +
    '<input id="board-image-input" class="visually-hidden-input" type="file" accept="image/*" multiple aria-label="Seleccionar fotografías para mi vision board">' +
    '<div class="vision-photo-dropzone" id="vision-photo-dropzone" tabindex="0" role="button" aria-label="Adjuntar fotografías al vision board" data-ext-action="pick-vision-images"><div class="vision-drop-icon">' + icon("upload") + '</div><strong>Arrastra tus fotos hasta aquí</strong><span>O toca para elegir desde tu galería, archivos o cámara.</span><span class="btn btn-secondary">Elegir fotografías</span><small>Formatos habituales · Puedes seleccionar varias fotografías a la vez</small></div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card spotlight-surface">' + cardTitle("Mi visión en palabras", "NORTE PERSONAL") +
        '<p class="serif" style="font-size:19px;line-height:1.58;margin:0">' + (v.description ? esc(v.description) : "Todavía no has escrito tu visión. Cuéntate cómo quieres que sea tu vida al cerrar 2027.") + '</p>' +
        '<div class="divider"></div><div class="form-grid"><div><div class="card-kicker">MI PALABRA</div><strong class="serif">' + esc(v.word || "Por definir") + '</strong></div><div><div class="card-kicker">MI PRINCIPIO CLAVE</div><strong class="serif">' + esc(v.oneThing || "Por definir") + '</strong></div></div>' +
        '<button type="button" class="btn btn-secondary btn-small mt-18" data-action="edit-vision">Editar declaración</button>' +
      '</div>' +
      '<div class="card spotlight-surface">' + cardTitle("También puedes añadir frases", "TUS RECORDATORIOS") +
        '<p class="form-note">Combina fotografías con frases cortas que te recuerden por qué elegiste esta dirección. Luego exporta tu collage como póster PNG de alta resolución.</p>' +
        '<div class="inline-actions mt-18"><button type="button" class="btn btn-secondary btn-small" data-ext-action="new-quote">' + icon("plus") + ' Añadir frase</button><button type="button" class="btn btn-secondary btn-small" data-ext-action="export-board">' + icon("download") + ' Exportar tablero PNG</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="card section-space vision-collection-card">' +
      cardTitle("Mi colección visual", "FOTOGRAFÍAS Y FRASES", boardAction) +
      (hasBoard ? '<span class="pill">' + allItems.length + ' elementos</span>' + filterBar : "") +
      (hasBoard ? '<div class="vision-board-grid mt-18" id="vision-board">' + visionBoardMarkup(true, activeFilter) + '</div>' : emptyState("Tu tablero todavía está vacío", "Pulsa «Adjuntar fotos» arriba para elegir fotografías desde tu dispositivo. También puedes añadir una frase para comenzar.")) +
    '</div>' +
    '<div class="card section-space" data-vision-declaration>' + cardTitle("Declaración completa", "VISIÓN, ESTÁNDARES Y NO NEGOCIABLES") +
      '<form data-form="vision"><div class="form-grid">' +
        field("Describe tu vida al 31 de diciembre de 2027", "description", v.description, { type: "textarea", full: true }) +
        field("Mi palabra para el año", "word", v.word) +
        field("La única cosa que facilita todo lo demás", "oneThing", v.oneThing) +
        field("Lo que aprendí en 2026", "lessons", v.lessons, { type: "textarea" }) +
        field("Mis nuevos estándares", "standards", v.standards, { type: "textarea" }) +
        field("Mis no negociables", "nonNegotiables", v.nonNegotiables, { type: "textarea" }) +
      '</div>' + formActions("Guardar mi visión") + '</form>' +
    '</div>';
}

function openVisionBoard() {
  const images = state.vision.images || [];
  const quotes = data().visionBoard.quotes || [];
  const node = document.createElement("div");
  node.className = "vision-board-fullscreen";
  node.innerHTML = '<div class="vision-board-fullscreen-panel" role="dialog" aria-modal="true" aria-label="Vision board completo">' +
    '<header class="vision-board-fullscreen-header"><div><div class="eyebrow">TU TABLERO VISUAL · ' + esc(state.profile.year || 2027) + '</div><h2>La vida que quieres construir.</h2><p>' + images.length + ' fotografías · ' + quotes.length + ' frases</p></div><button class="vision-board-close" type="button" data-ext-action="close-full-board" aria-label="Cerrar vision board">×</button></header>' +
    '<div class="vision-board-fullscreen-body"><div class="vision-board-grid vision-board-grid-full">' + visionBoardMarkup(false, "Todas") + '</div></div></div>';
  node.addEventListener("click", event => { if (event.target === node) node.remove(); });
  document.body.appendChild(node);
  node.querySelector("[data-ext-action='close-full-board']")?.focus();
  requestAnimationFrame(() => api.reflowVisionBoards?.());
}

function openVisionImage(id) {
  const item = (state.vision.images || []).find(image => image.id === id);
  if (!item) return;
  const viewer = document.createElement("div");
  viewer.className = "vision-image-viewer";
  viewer.innerHTML = '<button type="button" class="vision-image-close" data-ext-action="close-vision-image" aria-label="Cerrar fotografía">×</button><figure><img src="' + item.data + '" alt="' + esc(item.caption || item.category || "Fotografía de mi vision board") + '"><figcaption>' + esc(item.caption || item.category || "Mi visión") + '</figcaption></figure>';
  viewer.addEventListener("click", event => { if (!event.target.closest("img")) viewer.remove(); });
  document.body.appendChild(viewer);
  viewer.querySelector(".vision-image-close")?.focus();
}

function shuffleVisionPhotos() {
  const photos = state.vision.images || [];
  if (photos.length < 2) { toast("Necesitas al menos dos fotografías para mezclarlas.", true); return; }
  const photoIds = new Set(photos.map(photo => photo.id));
  const items = (data().visionBoard.quotes || []).concat(photos).sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  const slots = [];
  const photoSequence = [];
  items.forEach((item, index) => { if (photoIds.has(item.id)) { slots.push(index); photoSequence.push(item); } });
  const mixed = photoSequence.slice();
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  if (mixed.every((item, index) => item.id === photoSequence[index].id)) mixed.unshift(mixed.pop());
  slots.forEach((slot, index) => { items[slot] = mixed[index]; });
  items.forEach((item, index) => { item.order = index; });
  save();
  refresh();
  requestAnimationFrame(() => {
    document.querySelectorAll(".vision-board-grid:not(.vision-board-grid-full) .collage-item").forEach((card, index) => {
      card.classList.remove("board-shuffle-motion");
      card.style.animationDelay = (Math.min(index, 14) * 32) + "ms";
      void card.offsetWidth;
      card.classList.add("board-shuffle-motion");
      card.addEventListener("animationend", () => {
        card.classList.remove("board-shuffle-motion");
        card.style.removeProperty("animation-delay");
      }, { once: true });
    });
  });
  toast("Fotografías mezcladas. Tus frases conservan su posición.");
}

// Exportador de póster editorial PNG de alta resolución (2000 x 1400) sin deformar imágenes
function drawImageCover(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > br) {
    sw = img.height * br;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / br;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || "").split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, cy);
      line = word + " ";
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, cy);
}

async function exportVisionBoard() {
  const items = (state.vision.images || []).concat(data().visionBoard.quotes || [])
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  if (!items.length) {
    toast("Añade al menos una fotografía o frase antes de exportar.", true);
    return;
  }
  toast("Generando póster editorial en alta resolución...");

  const cols = items.length <= 2 ? Math.max(1, items.length) : items.length <= 6 ? 3 : 4;
  const rows = Math.ceil(items.length / cols);
  const W = 2000;
  const padX = 96;
  const headerH = 210;
  const footerH = 120;
  const gap = 42;
  const cellW = (W - padX * 2 - gap * (cols - 1)) / cols;
  const cellH = Math.round(cellW * 0.92);
  const H = Math.max(1400, headerH + rows * cellH + (rows - 1) * gap + footerH);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Fondo papel editorial con ligero degradado cálido
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#f7f4ec");
  bg.addColorStop(1, "#ece7da");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Marco fino dorado
  ctx.strokeStyle = "rgba(184, 149, 88, 0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // Encabezado
  ctx.fillStyle = "#b89558";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("TU DIRECCIÓN · " + (state.profile.year || 2027), padX, 108);
  ctx.fillStyle = "#242821";
  ctx.font = "500 62px Georgia, serif";
  ctx.fillText("VISION BOARD " + (state.profile.year || 2027), padX, 174);
  if (state.vision.word) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#56604b";
    ctx.font = "italic 34px Georgia, serif";
    ctx.fillText("Palabra del año: " + state.vision.word, W - padX, 168);
    ctx.textAlign = "left";
  }

  const tilts = [-0.025, 0.022, -0.014, 0.028, -0.018, 0.016];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = padX + col * (cellW + gap) + cellW / 2;
    const cy = headerH + row * (cellH + gap) + cellH / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilts[i % tilts.length]);

    // Sombra suave Polaroid
    ctx.shadowColor = "rgba(28, 30, 24, 0.18)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(-cellW / 2, -cellH / 2, cellW, cellH);
    ctx.shadowColor = "transparent";

    const innerPad = 18;
    const captionSpace = item.caption ? 48 : 18;
    const iw = cellW - innerPad * 2;
    const ih = cellH - innerPad - captionSpace;

    if (Object.prototype.hasOwnProperty.call(item, "data")) {
      await new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          try { drawImageCover(ctx, img, -iw / 2, -cellH / 2 + innerPad, iw, ih); } catch (e) {}
          resolve();
        };
        img.onerror = resolve;
        img.src = item.data;
      });
      if (item.caption) {
        ctx.fillStyle = "#3a3f35";
        ctx.font = "italic 22px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(String(item.caption).slice(0, 42), 0, cellH / 2 - 17);
        ctx.textAlign = "left";
      }
    } else {
      ctx.fillStyle = "#efe6d3";
      ctx.fillRect(-cellW / 2 + innerPad, -cellH / 2 + innerPad, cellW - innerPad * 2, cellH - innerPad * 2);
      ctx.fillStyle = "#b89558";
      ctx.font = "700 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(item.category || "MI VISIÓN").toUpperCase(), 0, -cellH / 2 + 64);
      ctx.fillStyle = "#2b3027";
      ctx.font = "500 28px Georgia, serif";
      wrapText(ctx, item.text || "", 0, -16, cellW - 86, 38);
      ctx.textAlign = "left";
    }

    // Cinta adhesiva decorativa superior
    ctx.fillStyle = "rgba(218, 201, 160, 0.72)";
    ctx.fillRect(-58, -cellH / 2 - 14, 116, 26);

    ctx.restore();
  }

  // Pie de página editorial
  ctx.fillStyle = "#7b7e73";
  ctx.font = "500 17px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(state.vision.oneThing || "Un año con intención · Pequeños pasos · Progreso real", W / 2, H - 64);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "vision-board-" + (state.profile.year || 2027) + ".png";
  a.click();
  toast("Póster PNG descargado en alta resolución.");
}

/* ==========================================================================
   Tutorial Interactivo Paso a Paso y Acompañamiento Spotlight
   ========================================================================== */
const VISION_GUIDE_STEPS = [
  {
    kicker: "ANTES DE EMPEZAR",
    title: "Define la vida que quieres construir.",
    intro: "Tu Vision Board no es solo un conjunto de fotos bonitas. Es una representación visual de la vida que quieres vivir y de la persona en la que quieres convertirte.",
    body: '<p>Imagina que hoy es <strong>31 de diciembre de 2027</strong>. ¿Qué tendría que haber pasado para sentir que fue un buen año?</p><div class="vision-guide-example"><span class="vision-guide-example-label">EJEMPLO</span><blockquote>“Vivo con más energía y disciplina. Cuido mi salud, entreno con constancia, avanzo profesionalmente, mantengo mis finanzas ordenadas y comparto experiencias importantes con las personas que quiero”.</blockquote></div><ul><li>Escribe en presente, como si ya estuvieras viviendo esa realidad.</li><li>Incluye salud, familia, trabajo, dinero, aprendizaje y experiencias.</li><li>Describe lo que realmente importa para ti.</li></ul>',
    action: "vision-guide-declaration",
    label: "Llévame al campo principal"
  },
  {
    kicker: "PASO 02 · TU NORTE",
    title: "Elige tus prioridades y estándares.",
    intro: "Convierte tu visión general en una brújula personal. Estos campos te recuerdan qué quieres priorizar y cómo quieres comportarte.",
    body: '<div class="vision-guide-field"><strong>Mi palabra para el año</strong><p>Una sola palabra que resuma la actitud que quieres mantener.</p><span>Ejemplos: constancia, equilibrio, valentía, expansión.</span></div><div class="vision-guide-field"><strong>La única cosa que facilita todo lo demás</strong><p>Identifica el cambio que tendría un efecto positivo en varias áreas de tu vida.</p><span>Ejemplo: ordenar mi rutina y proteger tiempo para entrenar, estudiar y descansar.</span></div><div class="vision-guide-field"><strong>Aprendizajes, estándares y no negociables</strong><p>Escribe qué aprendiste, qué comportamientos quieres mantener y qué no estás dispuesto a sacrificar.</p></div>',
    action: "vision-guide-declaration-all",
    label: "Guíame por estos campos"
  },
  {
    kicker: "PASO 03 · METAS CONCRETAS",
    title: "Convierte la visión en objetivos.",
    intro: "Una visión inspira, pero una meta concreta te dice qué resultado vas a buscar. Empieza con entre 5 y 8 metas principales.",
    body: '<div class="vision-guide-category-grid"><span>♡ Salud y bienestar</span><span>↗ Gimnasio y condición física</span><span>✦ Familia y relaciones</span><span>◈ Finanzas y patrimonio</span><span>⌘ Carrera y proyectos</span><span>◎ Estudios y aprendizaje</span><span>△ Viajes y experiencias</span><span>✧ Hobbies y crecimiento</span></div><div class="vision-guide-example"><span class="vision-guide-example-label">DESEO → META</span><p><strong>Deseo:</strong> estar en mejor condición física.</p><p><strong>Meta:</strong> entrenar con constancia y completar una carrera de 5 km antes de una fecha definida.</p></div>',
    action: "vision-guide-goals",
    label: "Guíame para crear un objetivo"
  },
  {
    kicker: "PASO 04 · FOTOGRAFÍAS",
    title: "Elige imágenes que representen cada meta.",
    intro: "Usa «Adjuntar fotos», arrastra imágenes directamente al tablero o pégalas con Ctrl+V desde el portapapeles.",
    body: '<p>Puedes tocar el botón <strong>Editar</strong> en cada foto para ponerle una leyenda y categoría, y filtrar luego tu collage por área.</p><div class="vision-guide-tip"><strong>Consejo:</strong> es mejor tener pocas fotos con significado profundo que llenar el tablero sin dirección.</div>',
    action: "vision-guide-upload",
    label: "Muéstrame dónde adjuntar fotos"
  },
  {
    kicker: "PASO 05 · TUS RECORDATORIOS",
    title: "Añade frases que te conecten con tus metas.",
    intro: "Las frases expresan con palabras lo que una imagen no siempre puede transmitir.",
    body: '<div class="vision-guide-example"><span class="vision-guide-example-label">EJEMPLOS</span><ul><li>“La constancia vale más que la motivación de un día”.</li><li>“Mi salud también es una prioridad”.</li><li>“Cada semana doy un paso hacia mi tranquilidad financiera”.</li></ul></div>',
    action: "vision-guide-quote",
    label: "Guíame para añadir una frase"
  },
  {
    kicker: "PASO 06 · DE LA IMAGEN A LA ACCIÓN",
    title: "Lleva tus metas a tu semana.",
    intro: "El tablero te recuerda hacia dónde vas. La planificación semanal y los hábitos te llevan hasta allí.",
    body: '<div class="vision-guide-field"><strong>1. Divide cada meta en hitos.</strong><p>Agrega pasos intermedios y subtareas dentro de cada objetivo.</p></div><div class="vision-guide-field"><strong>2. Programa una acción semanal.</strong><p>Convierte cada hito en una tarea concreta para esta semana.</p></div><div class="vision-guide-field"><strong>3. Usa el temporizador de enfoque (Pomodoro).</strong><p>Abre el icono del reloj arriba para trabajar en bloques de 25 o 50 minutos.</p></div>',
    action: "vision-guide-weekly",
    label: "Guíame para crear una tarea"
  },
  {
    kicker: "PASO 07 · REVISA Y CONSERVA",
    title: "Haz que tu tablero siga vivo.",
    intro: "Tu Vision Board puede evolucionar contigo durante todo el año.",
    body: '<ul><li>Abre <strong>«Ver vision board completo»</strong> para contemplar todas tus imágenes y frases.</li><li>Usa <strong>«Exportar tablero PNG»</strong> para descargar un póster en alta resolución.</li><li>Pulsa <strong>Ctrl+K</strong> en cualquier momento para buscar metas o saltar entre módulos.</li><li>Descarga respaldos JSON periódicos desde la barra superior.</li></ul><div class="vision-guide-warning"><strong>Respaldo seguro:</strong> tus datos se guardan localmente en este navegador. Muy pronto podrás sincronizar con Firebase desde «Cuenta y sincronización».</div>',
    action: "vision-guide-review",
    label: "Finalizar recorrido"
  }
];

let visionGuideStep = 0;
let visionGuideReturnFocus = null;
let visionGuideResumeStep = null;
let visionCoachFlow = [];
let visionCoachIndex = 0;
let visionCoachTarget = null;
let visionCoachTimer = null;

function closeVisionGuide() {
  const overlay = $(".vision-guide-overlay");
  if (!overlay) return;
  overlay.remove();
  if (visionGuideReturnFocus && typeof visionGuideReturnFocus.focus === "function") {
    visionGuideReturnFocus.focus();
  }
  visionGuideReturnFocus = null;
}

function renderVisionGuide() {
  const overlay = $(".vision-guide-overlay");
  if (!overlay) return;
  const step = VISION_GUIDE_STEPS[visionGuideStep];
  const total = VISION_GUIDE_STEPS.length;
  const progressVal = Math.round((visionGuideStep + 1) / total * 100);

  overlay.innerHTML =
    '<section class="vision-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="vision-guide-title">' +
      '<header class="vision-guide-header">' +
        '<div class="vision-guide-brand"><span class="vision-guide-mark">V</span><div><div class="vision-guide-overline">VISION BOARD 2027</div><strong>Guía paso a paso</strong></div></div>' +
        '<button type="button" class="vision-guide-close" data-ext-action="close-vision-guide" aria-label="Cerrar tutorial">×</button>' +
      '</header>' +
      '<div class="vision-guide-progress-wrap">' +
        '<div class="vision-guide-progress-meta"><span>PASO ' + String(visionGuideStep + 1).padStart(2, "0") + ' DE ' + String(total).padStart(2, "0") + '</span><strong>' + progressVal + '%</strong></div>' +
        '<div class="vision-guide-progress"><span style="width:' + progressVal + '%"></span></div>' +
      '</div>' +
      '<main class="vision-guide-content"><div class="vision-guide-kicker">' + step.kicker + '</div><h2 id="vision-guide-title">' + step.title + '</h2><p class="vision-guide-intro">' + step.intro + '</p><div class="vision-guide-body">' + step.body + '</div></main>' +
      '<footer class="vision-guide-footer">' +
        '<button type="button" class="btn btn-secondary" data-ext-action="vision-guide-prev" ' + (visionGuideStep === 0 ? "disabled" : "") + '>' + icon("chevronLeft") + ' Anterior</button>' +
        '<div class="vision-guide-footer-actions">' +
          '<button type="button" class="btn btn-secondary" data-ext-action="vision-guide-next" ' + (visionGuideStep === total - 1 ? "disabled" : "") + '>Siguiente ' + icon("chevronRight") + '</button>' +
          '<button type="button" class="btn" data-ext-action="' + step.action + '">' + step.label + ' ' + icon("arrow") + '</button>' +
        '</div>' +
      '</footer>' +
    '</section>';

  overlay.querySelector(".vision-guide-content")?.scrollTo(0, 0);
  overlay.querySelector(".vision-guide-close")?.focus();
}

function openVisionGuide(stepIndex = 0) {
  visionGuideStep = Math.max(0, Math.min(VISION_GUIDE_STEPS.length - 1, Number(stepIndex) || 0));
  visionGuideReturnFocus = document.activeElement;
  let overlay = $(".vision-guide-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "vision-guide-overlay";
    overlay.addEventListener("click", event => { if (event.target === overlay) closeVisionGuide(); });
    document.body.appendChild(overlay);
  }
  renderVisionGuide();
}

function advanceVisionGuide(direction) {
  visionGuideStep = Math.max(0, Math.min(VISION_GUIDE_STEPS.length - 1, visionGuideStep + direction));
  renderVisionGuide();
}

function clearVisionCoachTarget() {
  visionCoachTarget = null;
  $(".vision-coach-spotlight")?.remove();
  $(".vision-coach-popover")?.remove();
  window.removeEventListener("scroll", positionVisionCoach, true);
  window.removeEventListener("resize", positionVisionCoach);
}

function closeVisionCoach(showMessage = false) {
  if (visionCoachTimer) { clearTimeout(visionCoachTimer); visionCoachTimer = null; }
  clearVisionCoachTarget();
  visionCoachFlow = [];
  visionCoachIndex = 0;
  visionGuideResumeStep = null;
  if (showMessage) toast("Acompañamiento finalizado.");
}

function completeVisionCoachFlow() {
  if (visionCoachTimer) { clearTimeout(visionCoachTimer); visionCoachTimer = null; }
  clearVisionCoachTarget();
  visionCoachFlow = [];
  visionCoachIndex = 0;
  const next = visionGuideResumeStep;
  visionGuideResumeStep = null;
  if (next !== null && next < VISION_GUIDE_STEPS.length) {
    visionGuideStep = next;
    setTimeout(() => openVisionGuide(next), 240);
  } else {
    closeVisionGuide();
    toast("¡Recorrido completado! Ya puedes seguir construyendo tu Vision Board.");
    api.celebrate?.();
  }
}

function positionVisionCoach() {
  if (!visionCoachTarget || !visionCoachTarget.isConnected) return;
  const rect = visionCoachTarget.getBoundingClientRect();
  const spotlight = $(".vision-coach-spotlight");
  if (spotlight) {
    spotlight.style.top = Math.max(3, rect.top - 7) + "px";
    spotlight.style.left = Math.max(3, rect.left - 7) + "px";
    spotlight.style.width = Math.max(18, rect.width + 14) + "px";
    spotlight.style.height = Math.max(18, rect.height + 14) + "px";
  }
  const pop = $(".vision-coach-popover");
  if (pop) {
    const needsTop = rect.bottom + pop.offsetHeight + 28 > window.innerHeight;
    pop.style.top = needsTop ? "calc(12px + env(safe-area-inset-top, 0px))" : "auto";
    pop.style.bottom = needsTop ? "auto" : "calc(18px + env(safe-area-inset-bottom, 0px))";
  }
}

function renderVisionCoachPopover(step, index, missing = false) {
  const pop = document.createElement("aside");
  pop.className = "vision-coach-popover";
  pop.setAttribute("role", "status");
  const action = missing ? "vision-coach-retry" : step.activate ? "vision-coach-activate" : "vision-coach-next";
  const label = missing ? "Volver a buscar" : step.activate ? (step.buttonLabel || "Abrir") : step.isField ? "Ya lo completé" : "Continuar";
  const message = missing ? "No encontré ese control todavía. Comprueba que estás en la sección correcta y vuelve a intentarlo." : step.text;
  pop.innerHTML =
    '<div class="vision-coach-topline"><span>PASO ' + String(index + 1).padStart(2, "0") + ' DE ' + String(visionCoachFlow.length).padStart(2, "0") + '</span><button type="button" class="vision-coach-dismiss" data-ext-action="vision-coach-exit" aria-label="Cerrar indicación">×</button></div>' +
    '<strong class="vision-coach-title">' + (missing ? "No pude ubicar este elemento" : step.title) + '</strong><p>' + message + '</p>' +
    '<div class="vision-coach-actions"><button type="button" class="vision-coach-exit-link" data-ext-action="vision-coach-exit">Salir</button>' +
    '<div class="vision-coach-actions-right"><button type="button" class="vision-coach-skip" data-ext-action="vision-coach-skip">Saltar</button><button type="button" class="btn btn-small" data-ext-action="' + action + '">' + label + '</button></div></div>';
  document.body.appendChild(pop);
  positionVisionCoach();
}

function showVisionCoachStep(index, retry = 0) {
  if (visionCoachTimer) { clearTimeout(visionCoachTimer); visionCoachTimer = null; }
  clearVisionCoachTarget();
  visionCoachIndex = index;
  const step = visionCoachFlow[index];
  if (!step) { completeVisionCoachFlow(); return; }
  const target = document.querySelector(step.selector);
  const visible = target && target.getClientRects().length > 0;
  if (!visible) {
    if (retry < 36) { visionCoachTimer = setTimeout(() => showVisionCoachStep(index, retry + 1), 100); return; }
    renderVisionCoachPopover(step, index, true);
    return;
  }
  visionCoachTarget = target;
  target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  visionCoachTimer = setTimeout(() => {
    visionCoachTimer = null;
    if (!target.isConnected) { showVisionCoachStep(index, 0); return; }
    const spotlight = document.createElement("div");
    spotlight.className = "vision-coach-spotlight";
    spotlight.setAttribute("aria-hidden", "true");
    document.body.appendChild(spotlight);
    renderVisionCoachPopover(step, index, false);
    window.addEventListener("scroll", positionVisionCoach, true);
    window.addEventListener("resize", positionVisionCoach);
    positionVisionCoach();
  }, 380);
}

function startVisionCoach(flow, page = null) {
  const resumeAt = visionGuideResumeStep;
  closeVisionCoach();
  visionGuideResumeStep = resumeAt;
  visionCoachFlow = flow;
  if (page && state.ui.page !== page) api.navigate(page);
  visionCoachTimer = setTimeout(() => showVisionCoachStep(0), 120);
}

function advanceVisionCoach(activate = false) {
  const step = visionCoachFlow[visionCoachIndex];
  if (!step) return;
  if (activate) {
    const target = document.querySelector(step.selector);
    if (!target) { showVisionCoachStep(visionCoachIndex); return; }
    target.click();
    visionCoachTimer = setTimeout(() => showVisionCoachStep(visionCoachIndex + 1), 420);
  } else {
    showVisionCoachStep(visionCoachIndex + 1);
  }
}

function skipVisionCoachStep() {
  const step = visionCoachFlow[visionCoachIndex];
  if (!step) return;
  if (step.skipFlow) { completeVisionCoachFlow(); return; }
  showVisionCoachStep(visionCoachIndex + 1);
}

function runVisionGuideShortcut(action) {
  const resumeAt = visionGuideStep + 1;
  closeVisionGuide();
  visionGuideResumeStep = action === "vision-guide-review" ? null : resumeAt;

  if (action === "vision-guide-declaration") {
    startVisionCoach([{ selector: "#description", title: "Describe tu visión", text: "Escribe en presente cómo quieres vivir al cerrar 2027.", isField: true }], "vision");
  } else if (action === "vision-guide-declaration-all") {
    startVisionCoach([
      { selector: "#word", title: "Tu palabra del año", text: "Resume tu actitud en una sola palabra (ej. constancia).", isField: true },
      { selector: "#oneThing", title: "Tu principio clave", text: "Define el hábito o cambio con mayor impacto positivo.", isField: true },
      { selector: 'form[data-form="vision"] button[type="submit"]', title: "Guarda tu declaración", text: "Pulsa aquí para guardar toda tu visión.", dismissOnTargetClick: true }
    ], "vision");
  } else if (action === "vision-guide-goals") {
    startVisionCoach([
      { selector: 'button[data-action="new-goal"]', title: "Crea tu objetivo", text: "Pulsa este botón para abrir el formulario de metas.", activate: true, skipFlow: true, buttonLabel: "Abrir formulario" },
      { selector: "#title", title: "Nombre del objetivo", text: "Redacta un resultado concreto y medible.", isField: true },
      { selector: 'form[data-form="goal"] button[type="submit"]', title: "Guarda tu meta", text: "Pulsa para añadirla a tu plan anual.", dismissOnTargetClick: true }
    ], "goals");
  } else if (action === "vision-guide-upload") {
    startVisionCoach([{ selector: ".vision-upload-button", title: "Adjunta tus fotografías", text: "Pulsa aquí para elegir imágenes desde tu dispositivo o arrástralas directamente al tablero.", dismissOnTargetClick: true }], "vision");
  } else if (action === "vision-guide-quote") {
    startVisionCoach([
      { selector: 'button[data-ext-action="new-quote"]', title: "Añade una frase", text: "Abre el editor de frases para tu collage.", activate: true, skipFlow: true, buttonLabel: "Abrir formulario" },
      { selector: "#text", title: "Escribe tu frase", text: "Una idea breve que te recuerde tu norte.", isField: true },
      { selector: 'form[data-ext-form="quote"] button[type="submit"]', title: "Guardar en el tablero", text: "Tu frase aparecerá junto a tus fotografías.", dismissOnTargetClick: true }
    ], "vision");
  } else if (action === "vision-guide-weekly") {
    startVisionCoach([
      { selector: '.ext-toolbar button[data-action="new-task"]', title: "Añade una acción semanal", text: "Lleva tus metas a una tarea concreta esta semana.", activate: true, skipFlow: true, buttonLabel: "Crear tarea" },
      { selector: "#title", title: "Escribe la acción", text: "Usa un verbo claro: entrenar, estudiar, ahorrar...", isField: true },
      { selector: 'form[data-form="task"] button[type="submit"]', title: "Añadir a la semana", text: "Guarda la tarea para comenzar.", dismissOnTargetClick: true }
    ], "weekly");
  } else {
    completeVisionCoachFlow();
  }
}

/* ==========================================================================
   Objetivos Anuales (con 4 KPIs, Filtros por Trimestre y Edición)
   ========================================================================== */
function renderGoals() {
  const d = data();
  const qFilter = state.ui.goalFilter || "Todos";
  const allGoals = state.goals;
  const filtered = qFilter === "Todos" ? allGoals : allGoals.filter(g => g.quarter === qFilter);
  const completedCount = allGoals.filter(g => Number(g.progress) >= 100).length;
  const inProgressCount = allGoals.filter(g => Number(g.progress) > 0 && Number(g.progress) < 100).length;
  const avg = api.averageGoalProgress();

  const cards = filtered.length ? '<div class="grid grid-2">' + filtered.map(g => {
    const detail = d.goalDetails[g.id] || { milestones: [], subtasks: [], evidence: [] };
    const ms = detail.milestones || [];
    const done = ms.filter(m => m.done).length;
    const isDone = Number(g.progress) >= 100;

    return '<article class="card spotlight-surface">' +
      '<div class="card-title-row">' +
        '<div>' +
          '<span class="pill ' + (isDone ? "green" : "gold") + '">' + esc(g.quarter || "Sin trimestre") + (isDone ? " · Completado" : "") + '</span>' +
          '<h3 class="card-title mt-12">' + esc(g.title) + '</h3>' +
          '<div class="goal-meta">' + esc(g.area || "Personal") + (g.dueDate ? " · Fecha: " + dateText(g.dueDate) : " · Sin fecha límite") + '</div>' +
        '</div>' +
        '<div class="inline-actions">' +
          '<button type="button" class="edit-btn" data-action="edit-goal" data-id="' + g.id + '">Editar</button>' +
          '<button type="button" class="delete-btn" data-delete-goal="' + g.id + '">Eliminar</button>' +
        '</div>' +
      '</div>' +
      (g.description ? '<p class="form-note">' + esc(g.description) + '</p>' : "") +
      '<div class="progress-label mt-12"><span>Progreso principal</span><strong>' + Math.round(g.progress || 0) + '%</strong></div>' +
      '<div class="goal-control"><input type="range" min="0" max="100" step="5" value="' + (g.progress || 0) + '" data-ext-goal-progress="' + g.id + '" aria-label="Progreso de ' + esc(g.title) + '"></div>' +
      progress(g.progress || 0, isDone ? "gold" : "") +
      '<div class="goal-detail-toolbar">' +
        '<span class="small muted">' + done + '/' + ms.length + ' hitos</span>' +
        '<button type="button" class="link-btn" data-ext-action="add-milestone" data-id="' + g.id + '">+ Hito</button>' +
        '<button type="button" class="link-btn" data-ext-action="add-subtask" data-id="' + g.id + '">+ Acción</button>' +
        '<button type="button" class="link-btn" data-ext-action="add-evidence" data-id="' + g.id + '">+ Evidencia</button>' +
      '</div>' +
      (ms.length ? '<div class="task-list mt-12">' + ms.map(m =>
        '<div class="task-item"><button type="button" class="task-check ' + (m.done ? "checked" : "") + '" data-ext-toggle-milestone="' + g.id + '" data-id="' + m.id + '" aria-label="Marcar hito">' + (m.done ? icon("checkmark") : "") + '</button><span class="task-text ' + (m.done ? "done" : "") + '">' + esc(m.title) + '</span><span class="task-date">' + (m.dueDate ? dateText(m.dueDate) : "") + '</span><button type="button" class="delete-btn" data-ext-delete-milestone="' + g.id + '" data-id="' + m.id + '">×</button></div>'
      ).join("") + '</div>' : "") +
      (detail.evidence && detail.evidence.length ? '<div class="evidence-list mt-12">' + detail.evidence.map(ev =>
        '<div class="inline-actions small"><a href="' + safeUrl(ev.url) + '" target="_blank" rel="noopener">' + esc(ev.title || ev.url) + '</a><button type="button" class="delete-btn right" data-ext-delete-evidence="' + g.id + '" data-id="' + ev.id + '">×</button></div>'
      ).join("") + '</div>' : "") +
      (detail.subtasks && detail.subtasks.length ? '<div class="subtask-list mt-12">' + detail.subtasks.map(t =>
        '<div class="task-item"><button type="button" class="task-check ' + (t.done ? "checked" : "") + '" data-ext-toggle-subtask="' + g.id + '" data-id="' + t.id + '" aria-label="Marcar acción">' + (t.done ? icon("checkmark") : "") + '</button><span class="task-text ' + (t.done ? "done" : "") + '">' + esc(t.title) + '</span><button type="button" class="delete-btn" data-ext-delete-subtask="' + g.id + '" data-id="' + t.id + '">×</button></div>'
      ).join("") + '</div>' : "") +
    '</article>';
  }).join("") + '</div>'
    : emptyState(allGoals.length ? "No hay objetivos en " + qFilter : "Empieza por una meta importante",
        allGoals.length ? "Cambia el filtro de trimestre o crea una nueva meta para esta etapa." : "Crea objetivos concretos y añade hitos para dividir cada resultado en pasos manejables.",
        "new-goal", "Crear objetivo");

  return pageHead("05 · RESULTADOS", "Objetivos con un camino claro.", "Cada objetivo puede tener descripción, hitos intermedios, acciones relacionadas y evidencias.") +
    '<div class="grid grid-4">' +
      metricCard("Objetivos totales", allGoals.length, "en tu plan 2027", "target") +
      metricCard("Completados", completedCount, "al 100% de avance", "award") +
      metricCard("En progreso", inProgressCount, "con avance iniciado", "trend") +
      metricCard("Avance promedio", avg + "%", "entre todas tus metas", "grid") +
    '</div>' +
    '<div class="ext-toolbar section-space">' +
      '<div class="filter-pills">' +
        ["Todos", "Q1", "Q2", "Q3", "Q4"].map(q =>
          '<button type="button" class="filter-pill ' + (qFilter === q ? "active" : "") + '" data-ext-goal-filter="' + q + '">' + q + '</button>'
        ).join("") +
      '</div>' +
      '<button type="button" class="btn" data-action="new-goal">' + icon("plus") + ' Crear objetivo</button>' +
    '</div>' +
    '<div class="section-space">' + cards + '</div>';
}

/* ==========================================================================
   Hábitos (con modal de obstáculo sin prompt y edición)
   ========================================================================== */
function renderHabits() {
  const d = data();
  const month = state.ui.habitMonth || "2027-01";
  const parts = month.split("-").map(Number);
  const year = parts[0];
  const m = parts[1] - 1;
  const days = new Date(year, m + 1, 0).getDate();
  const stats = state.habits.map(h => {
    const logs = Object.keys(state.habitLogs).filter(k => (state.habitLogs[k] || []).includes(h.id)).sort();
    let streak = 0;
    const check = new Date();
    for (let i = 0; i < 366; i++) {
      const key = localISO(check);
      if ((state.habitLogs[key] || []).includes(h.id)) {
        streak++;
        check.setDate(check.getDate() - 1);
      } else if (i === 0) {
        check.setDate(check.getDate() - 1);
      } else break;
    }
    const thisMonth = logs.filter(k => k.startsWith(month)).length;
    return { h, logs, streak, thisMonth, rate: pct(thisMonth, days) };
  });

  const rows = state.habits.map(h =>
    '<tr><td><strong>' + esc(h.name) + '</strong><div class="small muted">' + esc(h.category || "Personal") + ' · meta ' + (h.targetDays || 7) + ' d/sem</div>' +
      '<div class="inline-actions mt-12" style="gap:4px"><button type="button" class="edit-btn" data-action="edit-habit" data-id="' + h.id + '">Editar</button><button type="button" class="edit-btn" data-ext-skip="' + h.id + '" data-date="' + today() + '">Obstáculo</button><button type="button" class="delete-btn" data-delete-habit="' + h.id + '">Eliminar</button></div></td>' +
    Array.from({ length: days }, (_, i) => {
      const date = year + "-" + String(m + 1).padStart(2, "0") + "-" + String(i + 1).padStart(2, "0");
      const active = (state.habitLogs[date] || []).includes(h.id);
      const reason = d.habitReasons[date + "|" + h.id];
      return '<td><button type="button" class="habit-cell ' + (active ? "active" : "") + '" data-ext-habit="' + h.id + '" data-date="' + date + '" data-tooltip-title="' + esc(h.name) + '" data-tooltip="' + esc(reason ? "Nota: " + reason : (active ? "Cumplido el " + date + ". Pulsa para desmarcar." : "Marcar como cumplido el " + date + ".")) + '" aria-label="' + esc(h.name) + " " + date + '">' + (active ? icon("checkmark") : "") + '</button></td>';
    }).join("") + '</tr>'
  ).join("");

  return pageHead("07 · CONSTANCIA", "Los hábitos que te construyen.", "Mide rachas, cumplimiento mensual y pequeñas recompensas. La constancia importa más que la perfección.") +
    '<div class="grid grid-3">' +
      metricCard("Hábitos activos", state.habits.length, "compromisos actuales", "check") +
      metricCard("Cumplidos hoy", state.habits.filter(h => (state.habitLogs[today()] || []).includes(h.id)).length, "marcas del día", "flame") +
      metricCard("Recompensas", Object.keys(d.habitRewards).length, "reconocimientos registrados", "award") +
    '</div>' +
    '<div class="card section-space">' +
      cardTitle("Mi registro diario", "MARCA CADA DÍA", '<button type="button" class="btn btn-small" data-action="new-habit">' + icon("plus") + ' Nuevo hábito</button>') +
      '<div class="month-controls"><button type="button" data-ext-habit-month="-1" aria-label="Mes anterior">' + icon("chevronLeft") + '</button><strong>' + esc(monthText(month)) + '</strong><button type="button" data-ext-habit-month="1" aria-label="Mes siguiente">' + icon("chevronRight") + '</button></div>' +
      (state.habits.length ? '<div class="habit-wrap mt-18"><table class="habit-table"><thead><tr><th>HÁBITO</th>' + Array.from({ length: days }, (_, i) => '<th>' + String(i + 1).padStart(2, "0") + '</th>').join("") + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
        : emptyState("Crea un hábito para comenzar", "Añade una rutina pequeña y registra cada vez que la completes.", "new-habit", "Crear hábito")) +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Tus estadísticas", "CONSTANCIA POR HÁBITO") +
        (stats.length ? stats.map(x => {
          const reward = d.habitRewards[x.h.id];
          return '<div class="budget-row"><div class="budget-row-head"><strong>' + esc(x.h.name) + '</strong><span>' + x.thisMonth + ' días · racha ' + x.streak + '</span></div>' + progress(x.rate) +
            '<div class="small muted mt-12">Meta semanal: ' + x.h.targetDays + ' días · Racha actual: ' + x.streak + ' días</div>' +
            (reward ? '<div class="reward-progress">' + (x.thisMonth >= reward.days ? "✓ Recompensa conseguida: " : "Meta de recompensa: ") + esc(reward.reward) + ' · ' + x.thisMonth + '/' + reward.days + ' días</div>' : "") + '</div>';
        }).join("") : emptyState("Aquí aparecerá tu evolución", "Cuando registres hábitos, verás tus estadísticas y rachas.")) +
      '</div>' +
      '<div class="card">' + cardTitle("Recompensas personales", "CELEBRA TUS AVANCES") +
        '<p class="form-note">Define cómo reconocerás tu constancia al cumplir una meta mensual.</p>' +
        (state.habits.length ? extForm("reward",
          field("Hábito", "habitId", state.habits[0].id, { type: "select", options: state.habits.map(h => ({ value: h.id, label: h.name })) }) +
          field("Recompensa", "reward", "", { required: true, placeholder: "Ej. Una salida especial" }) +
          field("Meta de días", "days", 20, { type: "number", min: 1, max: 366 }),
          "Guardar recompensa"
        ) : '<div class="form-note">Crea primero un hábito para vincularle una recompensa.</div>') +
      '</div>' +
    '</div>';
}

/* ==========================================================================
   Calendario, Aprendizaje, Bienestar, Diario, Viajes, Hitos, Evolución
   ========================================================================== */
function renderCalendar() {
  const d = data();
  const month = state.ui.calendarMonth || monthKey(today());
  const parts = month.split("-").map(Number);
  const year = parts[0];
  const m = parts[1] - 1;
  const mode = state.ui.calendarView || "month";
  const selected = state.ui.calendarDay || today();

  if (mode === "day") {
    const dayEvents = d.calendar.filter(e => e.date === selected).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
    const dayTasks = state.tasks.filter(t => t.date === selected);
    return pageHead("PLANIFICACIÓN · DÍA", "Tu día, con espacio para lo importante.", dateText(selected) + " · Combina compromisos y tareas con pausas conscientes.") +
      '<div class="ext-toolbar"><div class="inline-actions"><button type="button" class="icon-btn" data-ext-cal-day="-1" aria-label="Día anterior">' + icon("chevronLeft") + '</button><input type="date" value="' + selected + '" data-ext-select-day aria-label="Seleccionar fecha" style="min-height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--surface-input);color:var(--ink)"><button type="button" class="icon-btn" data-ext-cal-day="1" aria-label="Día siguiente">' + icon("chevronRight") + '</button></div><div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="month">Mes</button><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="week">Semana</button><button type="button" class="btn btn-small" data-ext-calendar-view="day">Día</button><button type="button" class="btn btn-small" data-ext-action="new-event-date" data-date="' + selected + '">' + icon("plus") + ' Evento</button></div></div>' +
      '<div class="card">' + cardTitle("Agenda del día", "BLOQUES Y COMPROMISOS") +
        (dayEvents.length ? dayEvents.map(e => '<div class="calendar-line"><strong>' + esc(e.start || "Sin hora") + (e.end ? " – " + esc(e.end) : "") + '</strong><div><b>' + esc(e.title) + '</b><p>' + esc(e.note || e.type) + '</p></div><button type="button" class="delete-btn" data-ext-delete="calendar" data-id="' + e.id + '">Eliminar</button></div>').join("") : emptyState("Sin eventos programados", "Puedes reservar un bloque para una actividad importante.")) +
        (dayTasks.length ? '<div class="divider"></div>' + dayTasks.map(t => '<div class="task-item"><button type="button" class="task-check ' + (t.done ? "checked" : "") + '" data-toggle-task="' + t.id + '">' + (t.done ? icon("checkmark") : "") + '</button><span class="task-text ' + (t.done ? "done" : "") + '">' + esc(t.title) + '</span><span class="task-date">' + esc(t.priority || "") + '</span></div>').join("") : "") +
      '</div>';
  }

  if (mode === "week") {
    const anchor = new Date(selected + "T12:00:00");
    const dow = (anchor.getDay() + 6) % 7;
    const start = new Date(anchor);
    start.setDate(anchor.getDate() - dow);
    const days = Array.from({ length: 7 }, (_, i) => {
      const z = new Date(start);
      z.setDate(start.getDate() + i);
      const date = localISO(z);
      const events = d.calendar.filter(e => e.date === date);
      const tasks = state.tasks.filter(t => t.date === date);
      return '<div class="day-column ' + (date === today() ? "is-today" : "") + '"><h4>' + new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "numeric" }).format(z) + '</h4>' +
        events.map(e => '<div class="day-task"><strong>' + esc(e.start || "") + '</strong> ' + esc(e.title) + '</div>').join("") +
        tasks.map(t => '<div class="day-task ' + (t.done ? "done" : "") + '">' + esc(t.title) + '</div>').join("") +
        '<button type="button" class="link-btn mt-12" data-ext-action="open-day" data-date="' + date + '">Ver día →</button></div>';
    }).join("");
    return pageHead("PLANIFICACIÓN · SEMANA", "Una semana con intención.", "Vista semanal de eventos y tareas, organizada por día.") +
      '<div class="ext-toolbar"><div class="inline-actions"><button type="button" class="icon-btn" data-ext-cal-day="-7">' + icon("chevronLeft") + '</button><strong>Semana de ' + dateText(localISO(start)) + '</strong><button type="button" class="icon-btn" data-ext-cal-day="7">' + icon("chevronRight") + '</button></div><div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="month">Mes</button><button type="button" class="btn btn-small" data-ext-calendar-view="week">Semana</button><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="day">Día</button></div></div><div class="day-plan">' + days + '</div>';
  }

  const first = new Date(year, m, 1);
  const offset = (first.getDay() + 6) % 7;
  const total = new Date(year, m + 1, 0).getDate();
  const cells = Array.from({ length: offset }, () => '<div class="calendar-cell muted-cell"></div>');
  for (let day = 1; day <= total; day++) {
    const date = year + "-" + String(m + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    const events = d.calendar.filter(e => e.date === date);
    const tasks = state.tasks.filter(t => t.date === date);
    cells.push('<div class="calendar-cell ' + (date === today() ? "today-cell" : "") + '" data-calendar-date="' + date + '"><button type="button" class="calendar-day" data-ext-action="new-event-date" data-date="' + date + '">' + day + '</button>' +
      events.slice(0, 3).map(e => '<div class="calendar-event event-' + esc(e.type) + '">' + esc(e.start || "") + ' ' + esc(e.title) + '</div>').join("") +
      tasks.slice(0, 2).map(t => '<div class="calendar-task">' + esc(t.title) + '</div>').join("") +
      ((events.length + tasks.length) > 5 ? '<small>+' + (events.length + tasks.length - 5) + ' más</small>' : "") + '</div>');
  }
  const upcoming = d.calendar.filter(e => e.date >= today()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 8);
  return pageHead("PLANIFICACIÓN", "Tu calendario, a tu ritmo.", "Organiza compromisos, bloques de tiempo, tareas y espacios para descansar.") +
    '<div class="ext-toolbar"><div class="inline-actions"><button type="button" class="btn btn-small" data-ext-calendar-view="month">Mes</button><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="week">Semana</button><button type="button" class="btn btn-secondary btn-small" data-ext-calendar-view="day">Día</button></div>' +
    '<div class="month-controls"><button type="button" data-ext-cal-month="-1">' + icon("chevronLeft") + '</button><strong>' + esc(monthText(month)) + '</strong><button type="button" data-ext-cal-month="1">' + icon("chevronRight") + '</button></div>' +
    '<div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-ext-action="new-event">' + icon("plus") + ' Bloque de tiempo</button><button type="button" class="btn btn-small" data-action="new-task">' + icon("plus") + ' Tarea</button></div></div>' +
    '<div class="card"><div class="calendar-grid calendar-weekdays">' + ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(x => '<div>' + x + '</div>').join("") + '</div><div class="calendar-grid">' + cells.join("") + '</div><p class="form-note mt-12">Pulsa el número de un día para crear un bloque de tiempo en esa fecha.</p></div>' +
    '<div class="card section-space">' + cardTitle("Próximos compromisos", "AGENDA") + (upcoming.length ? '<div class="goal-list">' + upcoming.map(e => '<div class="goal-row"><div><strong>' + esc(e.title) + '</strong><div class="goal-meta">' + dateText(e.date) + ' · ' + esc(e.start || "") + (e.end ? "–" + esc(e.end) : "") + ' · ' + esc(e.type) + '</div></div><button type="button" class="delete-btn" data-ext-delete="calendar" data-id="' + e.id + '">Eliminar</button></div>').join("") + '</div>' : emptyState("No hay eventos próximos", "Crea tu primer bloque de tiempo para organizar la agenda.")) + '</div>';
}

function renderLearning() {
  const d = data();
  const hours = d.studySessions.reduce((s, x) => s + (Number(x.minutes) || 0), 0) / 60;
  return pageHead("APRENDIZAJE", "Invierte en tus habilidades.", "Registra cursos, sesiones de estudio y aprendizajes que fortalecen tu desarrollo.") +
    '<div class="grid grid-3">' +
      metricCard("Cursos activos", d.courses.filter(c => c.progress < 100).length, "en desarrollo", "book") +
      metricCard("Cursos completados", d.courses.filter(c => c.progress >= 100).length, "al 100%", "check") +
      metricCard("Horas de estudio", hours.toFixed(1) + " h", "sesiones registradas", "clock") +
    '</div>' +
    '<div class="card section-space">' + cardTitle("Mis cursos y habilidades", "PLAN DE APRENDIZAJE", '<button type="button" class="btn btn-small" data-ext-action="new-course">' + icon("plus") + ' Añadir curso</button>') +
      (d.courses.length ? '<div class="grid grid-2">' + d.courses.map(c =>
        '<article class="review-card spotlight-surface"><h3>' + esc(c.name) + '</h3><p>' + esc(c.provider || "Estudio personal") + (c.dueDate ? " · Meta: " + dateText(c.dueDate) : "") + '</p>' +
        '<div class="progress-label"><span>Avance</span><strong>' + c.progress + '%</strong></div>' +
        '<div class="goal-control"><input type="range" min="0" max="100" step="5" value="' + c.progress + '" data-course-progress="' + c.id + '"></div>' +
        progress(c.progress, c.progress >= 100 ? "gold" : "") +
        '<div class="inline-actions mt-12"><button type="button" class="edit-btn" data-ext-action="edit-course" data-id="' + c.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="courses" data-id="' + c.id + '">Eliminar curso</button></div></article>'
      ).join("") + '</div>' : emptyStateExt("Tu siguiente habilidad empieza aquí", "Registra un curso o habilidad que quieras desarrollar.", "new-course", "Añadir curso")) +
    '</div>' +
    '<div class="card section-space">' + cardTitle("Registro de estudio", "APRENDE Y REFUERZA", '<button type="button" class="btn btn-small" data-ext-action="new-study">' + icon("plus") + ' Registrar sesión</button>') +
      (d.studySessions.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha</th><th>Curso</th><th>Duración</th><th>Aprendizaje</th><th></th></tr></thead><tbody>' +
        d.studySessions.slice().sort((a, b) => b.date.localeCompare(a.date)).map(s =>
          '<tr><td>' + dateText(s.date) + '</td><td>' + esc(d.courses.find(c => c.id === s.courseId)?.name || "Estudio libre") + '</td><td>' + s.minutes + ' min</td><td>' + esc(s.topic || s.lesson || "") + '</td><td><button type="button" class="delete-btn" data-ext-delete="studySessions" data-id="' + s.id + '">×</button></td></tr>'
        ).join("") + '</tbody></table></div>' : emptyState("Sin sesiones registradas", "Registra una sesión o completa un Pomodoro para medir tu aprendizaje.")) +
    '</div>';
}

function renderWellness() {
  const d = data();
  const month = monthKey(today());
  const acts = d.activities.filter(a => a.date.startsWith(month));
  const sleep = d.sleepLogs.filter(a => a.date.startsWith(month));
  const avg = sleep.length ? sleep.reduce((s, x) => s + Number(x.hours || 0), 0) / sleep.length : 0;
  return pageHead("BIENESTAR", "Cuida la energía con la que vives.", "Un registro personal y voluntario de actividad física y descanso. No sustituye el criterio médico.") +
    '<div class="grid grid-3">' +
      metricCard("Actividades", acts.length, "este mes", "sun") +
      metricCard("Tiempo activo", Math.round(acts.reduce((s, x) => s + Number(x.minutes || 0), 0) / 60 * 10) / 10 + " h", "actividad registrada", "clock") +
      metricCard("Sueño promedio", avg ? avg.toFixed(1) + " h" : "—", sleep.length + " noches registradas", "calendar") +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Actividad y movimiento", "REGISTRO PERSONAL", '<button type="button" class="btn btn-small" data-ext-action="new-activity">' + icon("plus") + ' Registrar</button>') +
        (acts.length ? '<div class="goal-list">' + acts.slice().sort((a, b) => b.date.localeCompare(a.date)).map(a =>
          '<div class="goal-row"><div><strong>' + ({ exercise: "Ejercicio", walk: "Caminata", mobility: "Movilidad", meditation: "Meditación", other: "Otro" }[a.type] || a.type) + '</strong><div class="goal-meta">' + dateText(a.date) + ' · ' + esc(a.note || "") + '</div></div><div class="inline-actions"><strong>' + a.minutes + ' min</strong><button type="button" class="delete-btn" data-ext-delete="activities" data-id="' + a.id + '">×</button></div></div>'
        ).join("") + '</div>' : emptyState("Sin actividades registradas", "Registra caminatas, entrenamientos o pausas activas.")) +
      '</div>' +
      '<div class="card">' + cardTitle("Descanso", "REGISTRO DE SUEÑO", '<button type="button" class="btn btn-small" data-ext-action="new-sleep">' + icon("plus") + ' Registrar</button>') +
        (sleep.length ? '<div class="goal-list">' + sleep.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(x =>
          '<div class="goal-row"><div><strong>' + dateText(x.date) + '</strong><div class="goal-meta">Calidad percibida: ' + esc(x.quality) + '</div></div><div class="inline-actions"><strong>' + x.hours + ' h</strong><button type="button" class="delete-btn" data-ext-delete="sleepLogs" data-id="' + x.id + '">×</button></div></div>'
        ).join("") + '</div>' : emptyState("Sin registros de descanso", "Anota tus horas dormidas y cómo percibiste la calidad del sueño.")) +
      '</div>' +
    '</div>';
}

function renderJournal() {
  const d = data();
  const entries = d.journal.slice().sort((a, b) => b.date.localeCompare(a.date));
  return pageHead("REFLEXIÓN", "Un espacio para escucharte.", "Registra lo que viviste, lo que sentiste y aquello que quieres recordar de tu proceso.") +
    '<div class="card">' + cardTitle("Tu diario personal", "PENSAMIENTOS, EXPERIENCIAS Y GRATITUD", '<button type="button" class="btn btn-small" data-ext-action="new-journal">' + icon("plus") + ' Nueva entrada</button>') +
      (entries.length ? '<div class="journal-list">' + entries.map(e =>
        '<article class="journal-entry"><div class="journal-date">' + dateText(e.date) + ' · ' + esc(e.mood || "") + '</div><h3>' + esc(e.title || "Una nota personal") + '</h3><p>' + esc(e.body) + '</p>' +
        (e.gratitude ? '<div class="journal-gratitude">Agradezco: ' + esc(e.gratitude) + '</div>' : "") +
        '<div class="inline-actions"><button type="button" class="edit-btn" data-ext-action="edit-journal" data-id="' + e.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="journal" data-id="' + e.id + '">Eliminar entrada</button></div></article>'
      ).join("") + '</div>' : emptyState("Las primeras líneas las escribes tú", "No necesitas escribir todos los días. Empieza cuando quieras.")) +
    '</div>';
}

function renderTravel() {
  const d = data();
  const trips = d.trips;
  return pageHead("EXPERIENCIAS", "Haz espacio para vivir.", "Guarda destinos, planes y experiencias que quieres vivir con fechas y presupuesto.") +
    '<div class="card">' + cardTitle("Mi lista de experiencias", "DESTINOS Y PLANES", '<button type="button" class="btn btn-small" data-ext-action="new-trip">' + icon("plus") + ' Añadir experiencia</button>') +
      (trips.length ? '<div class="grid grid-2">' + trips.map(t =>
        '<article class="review-card spotlight-surface"><span class="pill ' + (t.status === "done" ? "green" : "gold") + '">' + ({ wishlist: "Algún día", planned: "Planificado", done: "Realizado" }[t.status] || t.status) + '</span><h3 class="mt-12">' + esc(t.destination) + '</h3><p>' + (t.startDate ? dateText(t.startDate) : "Fecha por definir") + (t.endDate ? " — " + dateText(t.endDate) : "") + '</p><div class="review-score">' + money(t.budget || 0) + '</div><p>' + esc(t.notes || "Sin notas") + '</p><div class="inline-actions mt-12"><button type="button" class="edit-btn" data-ext-action="edit-trip" data-id="' + t.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="trips" data-id="' + t.id + '">Eliminar</button></div></article>'
      ).join("") + '</div>' : emptyState("¿Qué te gustaría vivir?", "Añade un destino, experiencia o aventura que quieras planificar.")) +
    '</div>';
}

function renderMilestones() {
  const d = data();
  const items = d.milestones.slice().sort((a, b) => b.date.localeCompare(a.date));
  return pageHead("RECUERDA LO QUE LOGRAS", "Tus momentos importantes.", "Un registro de avances, celebraciones y acontecimientos que forman parte de tu historia.") +
    '<div class="card">' + cardTitle("Mi línea de logros", "PEQUEÑOS Y GRANDES MOMENTOS", '<button type="button" class="btn btn-small" data-ext-action="new-milestone">' + icon("plus") + ' Registrar hito</button>') +
      (items.length ? '<div class="timeline">' + items.map(x =>
        '<article class="timeline-item"><div class="timeline-date">' + dateText(x.date) + ' · ' + esc(x.area) + '</div><h3>' + esc(x.title) + '</h3><p>' + esc(x.description || "") + '</p><div class="inline-actions"><button type="button" class="edit-btn" data-ext-action="edit-milestone" data-id="' + x.id + '">Editar</button><button type="button" class="delete-btn" data-ext-delete="milestones" data-id="' + x.id + '">Eliminar</button></div></article>'
      ).join("") + '</div>' : emptyState("Todavía no hay hitos registrados", "Cada logro merece un lugar en tu historia.")) +
    '</div>';
}

function renderEvolution() {
  const d = data();
  const goals = state.goals;
  const completed = goals.filter(g => Number(g.progress) >= 100).length;
  const avg = api.averageGoalProgress();
  const yearStr = String(state.profile.year || 2027);
  const saved = state.finances.entries.filter(e => String(e.date).startsWith(yearStr) && e.type === "saving").reduce((s, e) => s + Number(e.amount || 0), 0);
  const studyMins = d.studySessions.filter(x => String(x.date).startsWith(yearStr)).reduce((s, x) => s + Number(x.minutes || 0), 0);
  const habitMarks = Object.keys(state.habitLogs).filter(k => k.startsWith(yearStr)).reduce((s, k) => s + (state.habitLogs[k] || []).length, 0);
  const quarters = ["Q1", "Q2", "Q3", "Q4"].map(q => {
    const arr = goals.filter(g => g.quarter === q);
    return { q, total: arr.length, done: arr.filter(g => g.progress >= 100).length, avg: arr.length ? Math.round(arr.reduce((s, g) => s + (Number(g.progress) || 0), 0) / arr.length) : 0 };
  });

  return pageHead("BALANCE Y APRENDIZAJE", "Mira cuánto has avanzado.", "Un resumen visual de tus objetivos, finanzas, hábitos, formación y experiencias.") +
    '<div class="grid grid-4">' +
      metricCard("Objetivos completados", completed + "/" + goals.length, "metas al 100%", "target") +
      metricCard("Avance promedio", avg + "%", "de tus objetivos", "trend") +
      metricCard("Ahorro registrado", money(saved), "durante " + yearStr, "wallet") +
      metricCard("Horas de estudio", (studyMins / 60).toFixed(1) + " h", "durante " + yearStr, "book") +
    '</div>' +
    '<div id="life-wheel-slot" class="section-space"></div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Tu año por trimestres", "RESULTADOS POR ETAPA") +
        '<div class="quarter-grid">' + quarters.map(q => '<div class="quarter-box"><strong>' + q.q + '</strong><span>' + q.done + '/' + q.total + ' metas</span><div class="small muted mt-12">' + q.avg + '% promedio</div></div>').join("") + '</div>' +
      '</div>' +
      '<div class="card">' + cardTitle("Tu constancia", "ACCIONES REGISTRADAS") +
        '<div class="metric-value">' + habitMarks + '</div>' +
        '<p class="form-note">Marcas de hábitos registradas en ' + yearStr + '.</p>' +
        '<div class="divider"></div>' +
        '<div class="small muted">' + d.milestones.length + ' hitos · ' + d.journal.length + ' entradas de diario · ' + d.trips.filter(t => t.status === "done").length + ' experiencias realizadas</div>' +
      '</div>' +
    '</div>' +
    '<div class="card section-space">' + cardTitle("Tu reflexión de cierre", "LO QUE CONSTRUYES") +
      '<p class="serif" style="font-size:21px;line-height:1.55;margin:0 0 16px">«No eres solamente la suma de tus metas cumplidas. También eres lo que aprendiste, los hábitos que cuidaste y las veces que decidiste continuar.»</p>' +
      '<div class="inline-actions"><button type="button" class="btn" data-ext-action="print-report">' + icon("printer") + ' Imprimir / PDF</button><button type="button" class="btn btn-secondary" data-action="export">' + icon("download") + ' Descargar respaldo</button></div>' +
    '</div>';
}

/* ==========================================================================
   Cuenta y Sincronización (Local-First + Firebase listo + Supabase compatible)
   ========================================================================== */
function renderSync() {
  const fb = readFirebaseConfig();
  const cfg = readCloudConfig();
  const session = readSession();
  const hasFb = Boolean(fb.apiKey && fb.projectId);
  const hasSb = Boolean(cfg.url && cfg.key);

  return pageHead("CUENTA Y RESPALDO", "Tus datos, bajo tu control.", "Funciona 100% en tu dispositivo y está arquitectónicamente preparado para conectar Firebase cuando lo decidas.") +
    '<div class="cloud-providers-grid">' +
      '<article class="cloud-provider-card is-ready">' +
        '<div class="cloud-provider-head"><span class="pill green">Activo</span>' + icon("check") + '</div>' +
        '<h3>Local-First (Navegador)</h3>' +
        '<p>Tus objetivos, finanzas, diario y fotografías se guardan de inmediato en IndexedDB con espejo en localStorage. Privacidad total.</p>' +
        '<div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-action="export">' + icon("download") + ' Exportar JSON</button></div>' +
      '</article>' +
      '<article class="cloud-provider-card is-soon">' +
        '<div class="cloud-provider-head"><span class="pill gold">' + (hasFb ? "Config. guardada" : "Preparado") + '</span>' + icon("sparkles") + '</div>' +
        '<h3>Firebase + Firestore</h3>' +
        '<p>Arquitectura lista para conectar Firebase Auth y Cloud Firestore usando el adaptador estándar <code>window.VisionBoardCloud</code>.</p>' +
        '<span class="small muted">' + (hasFb ? "Proyecto: " + esc(fb.projectId) : "Pendiente de credenciales") + '</span>' +
      '</article>' +
      '<article class="cloud-provider-card">' +
        '<div class="cloud-provider-head"><span class="pill ' + (hasSb ? "gold" : "") + '">' + (hasSb ? "Configurado" : "Opcional") + '</span>' + icon("cloud") + '</div>' +
        '<h3>Supabase (Compatible)</h3>' +
        '<p>También conservamos el conector existente por si deseas sincronizar usando PostgreSQL con políticas RLS.</p>' +
        '<span class="small muted">' + (session ? "Sesión: " + esc(session.email || "activa") : "Sin sesión") + '</span>' +
      '</article>' +
    '</div>' +

    '<div class="card section-space">' +
      cardTitle("Preparar integración con Firebase", "CONFIGURACIÓN DEL PROYECTO (GUARDADA LOCALMENTE)") +
      '<p class="form-note">Cuando crees tu proyecto en Firebase Console, pega tus credenciales públicas aquí. Se guardarán únicamente en este navegador hasta que añadas el SDK oficial.</p>' +
      '<form data-ext-form="firebase-config"><div class="form-grid">' +
        field("API Key de Firebase", "apiKey", fb.apiKey || "", { placeholder: "AIzaSy..." }) +
        field("Project ID", "projectId", fb.projectId || "", { placeholder: "mi-visionboard-2027" }) +
        field("Auth Domain", "authDomain", fb.authDomain || "", { placeholder: "mi-visionboard-2027.firebaseapp.com" }) +
        field("App ID", "appId", fb.appId || "", { placeholder: "1:123456:web:abcdef" }) +
      '</div><div class="field-actions"><button type="submit" class="btn">Guardar configuración Firebase</button></div></form>' +
      '<div class="divider"></div>' +
      '<div class="small muted mb-12">Ejemplo del adaptador listo para conectar el SDK de Firebase cuando quieras activarlo:</div>' +
      '<pre class="cloud-code-box">window.VisionBoardCloud.registerProvider("firebase", {\n  async push(estado) { /* Guardar documento en Firestore */ },\n  async pull() { /* Leer documento desde Firestore */ }\n});</pre>' +
    '</div>' +

    '<div class="card section-space">' +
      cardTitle("Conector Supabase (opcional)", "URL DEL PROYECTO Y CLAVE PÚBLICA ANON") +
      '<form data-ext-form="cloud-config"><div class="form-grid">' +
        field("Project URL", "url", cfg.url || "", { full: true, placeholder: "https://xxxx.supabase.co" }) +
        field("Anon public key", "key", cfg.key || "", { full: true, placeholder: "Clave pública anon del proyecto" }) +
      '</div><div class="field-actions"><button type="submit" class="btn btn-secondary">Guardar configuración Supabase</button></div></form>' +
      '<div class="divider"></div>' +
      '<form data-ext-form="cloud-auth"><div class="form-grid">' +
        field("Correo electrónico", "email", session?.email || "", { type: "email", required: true }) +
        field("Contraseña", "password", "", { type: "password", required: true }) +
      '</div><div class="field-actions"><button type="submit" class="btn btn-secondary" name="authMode" value="signup">Crear cuenta</button><button type="submit" class="btn" name="authMode" value="signin">Iniciar sesión</button></div></form>' +
      (session ? '<div class="divider"></div><div class="inline-actions"><span class="small muted">Sesión activa: ' + esc(session.email || "") + '</span><button type="button" class="btn btn-secondary btn-small" data-ext-action="cloud-push">Subir datos locales</button><button type="button" class="btn btn-secondary btn-small" data-ext-action="cloud-pull">Descargar nube</button><button type="button" class="btn btn-quiet" data-ext-action="cloud-logout">Cerrar sesión</button></div>' : "") +
    '</div>';
}

function dueReminders() {
  const tasks = state.tasks.filter(t => !t.done && t.date <= today()).map(t => ({ title: t.title, date: t.date, kind: t.date < today() ? "Vencida" : "Hoy" }));
  const events = data().calendar.filter(e => e.date === today()).map(e => ({ title: e.title, date: e.date, kind: "Evento hoy" }));
  const subs = data().subscriptions.filter(s => s.nextDate && s.nextDate <= today()).map(s => ({ title: s.name + " · " + money(s.amount), date: s.nextDate, kind: "Pago pendiente" }));
  const goals = state.goals.filter(g => g.dueDate && g.dueDate <= today() && g.progress < 100).map(g => ({ title: g.title, date: g.dueDate, kind: "Objetivo por revisar" }));
  return tasks.concat(events, subs, goals).sort((a, b) => a.date.localeCompare(b.date));
}

function renderNotifications() {
  const d = data();
  const items = dueReminders();
  return pageHead("RECORDATORIOS", "No pierdas de vista lo importante.", "Revisa tareas vencidas, eventos de hoy, pagos pendientes y objetivos que necesitan atención.") +
    '<div class="grid grid-3">' +
      metricCard("Pendientes", items.length, "elementos por revisar", "check") +
      metricCard("Eventos hoy", d.calendar.filter(e => e.date === today()).length, "en tu agenda", "calendar") +
      metricCard("Tareas vencidas", state.tasks.filter(t => !t.done && t.date < today()).length, "sin completar", "clock") +
    '</div>' +
    '<div class="card section-space">' + cardTitle("Centro de recordatorios", "AGENDA Y PENDIENTES", '<button type="button" class="btn btn-small" data-ext-action="request-notifications">Activar notificaciones</button>') +
      (items.length ? '<div class="goal-list">' + items.map(x => '<div class="goal-row"><div><strong>' + esc(x.title) + '</strong><div class="goal-meta">' + dateText(x.date) + '</div></div><span class="pill ' + (x.kind === "Vencida" ? "red" : "gold") + '">' + x.kind + '</span></div>').join("") + '</div>' : emptyState("Todo tranquilo por aquí", "No hay tareas vencidas, pagos pendientes ni eventos para hoy.")) +
    '</div>' +
    '<div class="card section-space"><p class="form-note">Las notificaciones locales se muestran cuando la aplicación está abierta o autorizada en el navegador.</p><button type="button" class="btn btn-secondary btn-small" data-ext-action="notify-summary">Mostrar resumen de hoy</button></div>';
}

function renderMore() {
  const modules = [
    { id: "inicio", label: "Resumen", icon: "grid", description: "Tu panel principal, Rueda de la Vida e indicadores." },
    { id: "vision", label: "Mi visión", icon: "sun", description: "Tu tablero de fotografías, filtros y frases." },
    { id: "ideal", label: "Mi día ideal", icon: "clock", description: "La rutina cotidiana que quieres construir." },
    { id: "career", label: "Carrera y proyectos", icon: "briefcase", description: "Metas profesionales y hoja de ruta." },
    { id: "finances", label: "Finanzas", icon: "wallet", description: "Ingresos, gastos, presupuestos y ahorro." },
    { id: "goals", label: "Objetivos anuales", icon: "target", description: "Metas, hitos, tareas y evidencias." },
    { id: "weekly", label: "Planificador semanal", icon: "calendar", description: "Tus acciones y prioridades por semana." },
    { id: "habits", label: "Seguimiento de hábitos", icon: "check", description: "Constancia, rachas y recompensas." },
    { id: "reviews", label: "Revisión mensual", icon: "book", description: "Logros y aprendizajes de cada mes." },
    { id: "commitment", label: "Mi compromiso", icon: "feather", description: "Tu promesa personal." },
    { id: "calendar", label: "Calendario", icon: "calendar", description: "Vistas mensual, semanal y diaria." },
    { id: "learning", label: "Aprendizaje", icon: "book", description: "Cursos, habilidades y sesiones de estudio." },
    { id: "wellness", label: "Bienestar", icon: "sun", description: "Actividad física y descanso." },
    { id: "journal", label: "Diario personal", icon: "feather", description: "Reflexiones, emociones y gratitud." },
    { id: "travel", label: "Viajes y experiencias", icon: "image", description: "Destinos y experiencias por vivir." },
    { id: "milestones", label: "Hitos y logros", icon: "award", description: "Tu historial de momentos importantes." },
    { id: "evolution", label: "Mi evolución", icon: "trend", description: "Tu balance anual y Rueda de la Vida." },
    { id: "notifications", label: "Recordatorios", icon: "check", description: "Tareas, eventos y pagos por revisar." },
    { id: "sync", label: "Cuenta y sincronización", icon: "cloud", description: "Respaldo local y Firebase preparado." }
  ];
  return pageHead("NAVEGACIÓN", "Todos tus espacios.", "Accede rápidamente a cualquiera de los 19 módulos de Vision Board 2027.") +
    '<div class="more-module-grid">' + modules.map(m =>
      '<button type="button" class="more-module-card spotlight-surface" data-page="' + m.id + '">' +
        '<span class="more-module-icon">' + icon(m.icon) + '</span>' +
        '<span class="more-module-title">' + esc(m.label) + '</span>' +
        '<span class="more-module-description">' + esc(m.description) + '</span>' +
        icon("arrow") +
      '</button>'
    ).join("") + '</div>';
}

/* ==========================================================================
   Dashboard Mejorado (con espacio para la Rueda de la Vida 2027)
   ========================================================================== */
function renderDashboardEnhanced() {
  const d = data();
  const goals = state.goals;
  const completed = goals.filter(g => Number(g.progress) >= 100).length;
  const avg = api.averageGoalProgress();
  const logs = state.habitLogs[today()] || [];
  const habitsPct = state.habits.length ? Math.round(logs.length / state.habits.length * 100) : 0;
  const month = monthKey(today());
  const entries = state.finances.entries.filter(e => String(e.date).startsWith(month));
  const inc = entries.filter(e => e.type === "income").reduce((s, e) => s + Number(e.amount || 0), 0);
  const out = entries.filter(e => e.type === "expense").reduce((s, e) => s + Number(e.amount || 0), 0);
  const study = d.studySessions.filter(x => x.date.startsWith(month)).reduce((s, x) => s + Number(x.minutes || 0), 0);
  const overdue = dueReminders().length;
  const nextTasks = state.tasks.filter(t => !t.done && t.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const nextEvents = d.calendar.filter(e => e.date >= today()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4);
  const yearStr = String(state.profile.year || 2027);
  const chart = MONTHS.map((m, i) => {
    const key = yearStr + "-" + String(i + 1).padStart(2, "0");
    return state.finances.entries.filter(e => e.type === "expense" && String(e.date).startsWith(key)).reduce((s, e) => s + Number(e.amount || 0), 0);
  });
  const maxChart = Math.max(1, ...chart);

  return pageHead("TU ESPACIO PERSONAL", "Tu " + yearStr + ", con intención.", "Una vista integral de tu vida en movimiento: objetivos, equilibrio, dinero, hábitos y próximos pasos.") +
    '<div class="hero-card">' +
      '<div class="hero-copy">' +
        '<div class="hero-kicker">TU PLAN · TU PROCESO · TU AÑO</div>' +
        '<h2 class="hero-title">Construye una vida que se sienta tan bien como se ve.</h2>' +
        '<p>Menos intención dispersa. Más decisiones pequeñas, medibles y sostenibles cada semana.</p>' +
        '<div class="inline-actions">' +
          '<button type="button" class="btn hero-cta" data-page="vision">Revisar mi visión ' + icon("arrow") + '</button>' +
          '<button type="button" class="btn hero-cta" style="background:rgba(255,255,255,0.1);color:#f8f4eb;border-color:rgba(223,194,135,0.42);box-shadow:none" data-ext-action="open-vision-guide">' + icon("book") + ' Guía rápida</button>' +
        '</div>' +
      '</div>' +
      '<div class="hero-progress"><div class="ring" style="--p:' + avg + '%"><span class="ring-value">' + avg + '%</span></div><div class="ring-caption">AVANCE DE OBJETIVOS</div></div>' +
    '</div>' +
    '<div class="grid grid-4 section-space">' +
      metricCard("Metas completadas", completed + "/" + goals.length, "objetivos al 100%", "target") +
      metricCard("Hábitos de hoy", habitsPct + "%", logs.length + " de " + state.habits.length + " cumplidos", "check") +
      metricCard("Balance del mes", money(inc - out), "ingresos menos gastos", "wallet") +
      metricCard("Pendientes a revisar", overdue, "tareas, eventos y pagos", "calendar") +
    '</div>' +
    '<div id="life-wheel-slot" class="section-space"></div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Objetivos en movimiento", "TU PROGRESO", '<button type="button" class="link-btn" data-page="goals">Ver objetivos →</button>') +
        (goals.length ? goals.slice(0, 5).map(g => '<div class="budget-row"><div class="budget-row-head"><strong>' + esc(g.title) + '</strong><span>' + g.progress + '%</span></div>' + progress(g.progress, g.progress >= 100 ? "gold" : "") + '</div>').join("")
          : emptyState("Una meta puede cambiar tu rumbo", "Empieza definiendo un resultado importante.", "new-goal", "Crear objetivo")) +
      '</div>' +
      '<div class="card">' + cardTitle("Agenda próxima", "LO QUE VIENE", '<button type="button" class="link-btn" data-page="calendar">Abrir calendario →</button>') +
        (nextEvents.length ? nextEvents.map(e => '<div class="goal-row"><div><strong>' + esc(e.title) + '</strong><div class="goal-meta">' + dateText(e.date) + ' · ' + esc(e.start || "") + '</div></div><span class="pill">' + esc(e.type) + '</span></div>').join("")
          : emptyStateExt("Tu agenda está abierta", "Añade un bloque de tiempo para organizar tu semana.", "new-event", "Crear evento")) +
      '</div>' +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Gastos a lo largo del año", "FINANZAS · " + yearStr) +
        '<div class="bar-chart">' + chart.map((v, i) => '<div class="bar-col"><div class="bar-value">' + (v ? Math.round(v) : "") + '</div><div class="bar-track"><i style="height:' + Math.max(2, v / maxChart * 100) + '%;animation-delay:' + (i * 28) + 'ms"></i></div><small>' + MONTHS[i].slice(0, 3) + '</small></div>').join("") + '</div>' +
        '<p class="form-note">Montos en soles. Solo se muestran movimientos registrados.</p>' +
      '</div>' +
      '<div class="card">' + cardTitle("Tu aprendizaje", "HORAS DE ESTUDIO ESTE MES") +
        '<div class="metric-value">' + (study / 60).toFixed(1) + ' h</div>' +
        '<div class="progress-label mt-18"><span>Meta de referencia: 10 h</span><strong>' + pct(study, 600) + '%</strong></div>' +
        progress(Math.min(100, pct(study, 600)), "gold") +
        '<p class="form-note mt-12">Registra sesiones o usa el temporizador Pomodoro superior para sumar tiempo automáticamente.</p>' +
        '<button type="button" class="link-btn mt-12" data-page="learning">Ir a Aprendizaje →</button>' +
      '</div>' +
    '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Próximas tareas", "UN PASO A LA VEZ") +
        (nextTasks.length ? nextTasks.map(t => '<div class="task-item"><button type="button" class="task-check" data-toggle-task="' + t.id + '" aria-label="Marcar tarea como completada"></button><span class="task-text">' + esc(t.title) + '</span><span class="task-date">' + dateText(t.date) + '</span></div>').join("")
          : emptyState("No hay tareas pendientes", "Añade una acción concreta a tu semana.", "new-task", "Añadir tarea")) +
      '</div>' +
      '<div class="card">' + cardTitle("Tu tablero personal", "RECUERDA TU DIRECCIÓN") +
        '<p class="serif" style="font-size:21px;line-height:1.5;margin:0 0 16px">' + esc(state.vision.oneThing || "Una dirección clara convierte las pequeñas decisiones en progreso real.") + '</p>' +
        '<div class="inline-actions"><button type="button" class="btn btn-secondary btn-small" data-page="milestones">Mis logros</button><button type="button" class="btn btn-secondary btn-small" data-page="evolution">Ver mi evolución</button></div>' +
      '</div>' +
    '</div>';
}

/* ==========================================================================
   Planificador Semanal Mejorado (con casillas, botón Hoy y Prioridades Altas)
   ========================================================================== */
function renderWeeklyEnhanced() {
  const offset = Number(state.ui.weekOffset) || 0;
  const week = api.weekDates(offset);
  const firstISO = localISO(week[0]);
  const lastISO = localISO(week[6]);
  const label = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short" }).format(week[0]) + " — " + new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric" }).format(week[6]);
  const dayNames = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const priorities = state.tasks.filter(t => t.priority === "Alta" && !t.done && t.date >= firstISO && t.date <= lastISO);

  return pageHead("06 · EJECUCIÓN", "Una semana a la vez.", "Combina tareas interactivas y bloques de tiempo para avanzar con enfoque.") +
    '<div class="ext-toolbar">' +
      '<div class="inline-actions">' +
        '<button type="button" class="icon-btn" data-week-shift="-1" aria-label="Semana anterior">' + icon("chevronLeft") + '</button>' +
        '<strong class="serif" style="font-size:17px">' + label + '</strong>' +
        '<button type="button" class="icon-btn" data-week-shift="1" aria-label="Semana siguiente">' + icon("chevronRight") + '</button>' +
        (offset !== 0 ? '<button type="button" class="btn btn-secondary btn-small" data-week-shift="reset">Esta semana</button>' : "") +
      '</div>' +
      '<div class="inline-actions">' +
        '<button type="button" class="btn btn-secondary btn-small" data-ext-action="new-event">' + icon("plus") + ' Bloque horario</button>' +
        '<button type="button" class="btn btn-small" data-action="new-task">' + icon("plus") + ' Tarea</button>' +
      '</div>' +
    '</div>' +
    '<div class="day-plan">' + week.map((dt, i) => {
      const day = localISO(dt);
      const events = data().calendar.filter(e => e.date === day).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
      const tasks = state.tasks.filter(t => t.date === day);
      return '<div class="day-column ' + (day === today() ? "is-today" : "") + '"><h4>' + dayNames[i] + ' · ' + dt.getDate() + '</h4>' +
        events.map(e => '<div class="day-task"><div class="day-task-head"><span><strong>' + esc(e.start || "") + '</strong> ' + esc(e.title) + '</span><button type="button" class="delete-btn" data-ext-delete="calendar" data-id="' + e.id + '" aria-label="Eliminar evento">×</button></div></div>').join("") +
        tasks.map(t => '<div class="day-task ' + (t.done ? "done" : "") + '"><div class="day-task-head"><button type="button" class="task-check ' + (t.done ? "checked" : "") + '" data-toggle-task="' + t.id + '" aria-label="Marcar tarea">' + (t.done ? icon("checkmark") : "") + '</button><span>' + esc(t.title) + '</span><button type="button" class="delete-btn" data-delete-task="' + t.id + '" aria-label="Eliminar tarea">×</button></div>' + (t.time ? '<small>' + esc(t.time) + '</small>' : "") + '</div>').join("") +
        (!events.length && !tasks.length ? '<div class="small muted">Espacio libre</div>' : "") +
      '</div>';
    }).join("") + '</div>' +
    '<div class="grid grid-2 section-space">' +
      '<div class="card">' + cardTitle("Prioridades altas de la semana", "ENFOQUE ESENCIAL") +
        (priorities.length ? '<div class="task-list">' + priorities.map(t => '<div class="task-item"><button type="button" class="task-check" data-toggle-task="' + t.id + '"></button><span class="pill gold">Alta</span><span class="task-text">' + esc(t.title) + '</span><span class="task-date">' + dateText(t.date) + '</span></div>').join("") + '</div>'
          : emptyState("Sin prioridades urgentes", "Marca una tarea con prioridad alta para destacarla aquí.")) +
      '</div>' +
      '<div class="card">' + cardTitle("Cierre semanal", "LOGROS Y APRENDIZAJES") +
        '<p class="serif" style="font-size:19px;line-height:1.5;margin:0 0 10px">«No necesitas hacer todo. Necesitas hacer lo importante con constancia.»</p>' +
        '<p class="form-note">Al finalizar la semana, registra tus resultados en tu diario o revisión mensual.</p>' +
        '<div class="inline-actions mt-12"><button type="button" class="btn btn-secondary btn-small" data-page="journal">Escribir reflexión</button><button type="button" class="btn btn-secondary btn-small" data-page="reviews">Revisión mensual</button></div>' +
      '</div>' +
    '</div>';
}

ext.renderers = {
  inicio: renderDashboardEnhanced,
  more: renderMore,
  vision: renderVision,
  finances: renderFinance,
  goals: renderGoals,
  habits: renderHabits,
  weekly: renderWeeklyEnhanced,
  calendar: renderCalendar,
  learning: renderLearning,
  wellness: renderWellness,
  journal: renderJournal,
  travel: renderTravel,
  milestones: renderMilestones,
  evolution: renderEvolution,
  sync: renderSync,
  notifications: renderNotifications
};

/* ==========================================================================
   Eventos, Envíos de Formularios y Gestión de Fotografías
   ========================================================================== */
function handleExtAction(action, target) {
  if (action === "close") { $(".modal-backdrop:not(.confirm-backdrop)")?.remove(); }
  else if (action === "open-full-board") openVisionBoard();
  else if (action === "close-full-board") $(".vision-board-fullscreen")?.remove();
  else if (action === "preview-vision-image") openVisionImage(target.dataset.id);
  else if (action === "close-vision-image") $(".vision-image-viewer")?.remove();
  else if (action === "shuffle-vision-photos") shuffleVisionPhotos();
  else if (action === "open-vision-guide") openVisionGuide();
  else if (action === "close-vision-guide") closeVisionGuide();
  else if (action === "vision-guide-next") advanceVisionGuide(1);
  else if (action === "vision-guide-prev") advanceVisionGuide(-1);
  else if (action === "vision-coach-next") advanceVisionCoach(false);
  else if (action === "vision-coach-activate") advanceVisionCoach(true);
  else if (action === "vision-coach-skip") skipVisionCoachStep();
  else if (action === "vision-coach-retry") showVisionCoachStep(visionCoachIndex, 0);
  else if (action === "vision-coach-exit") closeVisionCoach();
  else if (action.startsWith("vision-guide-")) runVisionGuideShortcut(action);
  else if (action === "pick-vision-images") $("#board-image-input")?.click();
  else if (action === "new-transaction") openAddTransaction();
  else if (action === "edit-transaction") openAddTransaction(target.dataset.id);
  else if (action === "new-budget") openBudget();
  else if (action === "new-debt") openDebt();
  else if (action === "edit-debt") openDebt(target.dataset.id);
  else if (action === "new-subscription") openSubscription();
  else if (action === "edit-subscription") openSubscription(target.dataset.id);
  else if (action === "new-event" || action === "new-event-date") {
    openEvent();
    if (action === "new-event-date" && target.dataset.date) {
      const x = $("#date", $(".modal"));
      if (x) x.value = target.dataset.date;
    }
  }
  else if (action === "new-course") openCourse();
  else if (action === "edit-course") openCourse(target.dataset.id);
  else if (action === "new-study") openStudySession();
  else if (action === "new-activity") openActivity();
  else if (action === "new-sleep") openSleep();
  else if (action === "new-journal") openJournal();
  else if (action === "edit-journal") openJournal(target.dataset.id);
  else if (action === "new-trip") openTrip();
  else if (action === "edit-trip") openTrip(target.dataset.id);
  else if (action === "new-milestone") openMilestone();
  else if (action === "edit-milestone") openMilestone(target.dataset.id);
  else if (action === "new-quote") openQuoteModal();
  else if (action === "edit-quote") openQuoteModal(target.dataset.id);
  else if (action === "categorize-image") openEditImage(target.dataset.id);
  else if (action === "add-milestone") {
    const goal = state.goals.find(g => g.id === target.dataset.id);
    extModal("Añadir hito a " + esc(goal?.title || "objetivo"), extForm("goal-milestone", field("Hito", "title", "", { full: true, required: true }) + formDate("dueDate", today()), "Guardar hito", '<input type="hidden" name="goalId" value="' + esc(target.dataset.id) + '">'));
  }
  else if (action === "add-subtask") {
    extModal("Añadir acción relacionada", extForm("goal-subtask", field("Acción", "title", "", { full: true, required: true }), "Guardar acción", '<input type="hidden" name="goalId" value="' + esc(target.dataset.id) + '">'));
  }
  else if (action === "add-evidence") {
    extModal("Añadir evidencia o recurso", extForm("goal-evidence", field("Título", "title", "", { full: true }) + field("Enlace (URL)", "url", "", { type: "url", full: true, required: true, placeholder: "https://..." }), "Guardar evidencia", '<input type="hidden" name="goalId" value="' + esc(target.dataset.id) + '">'));
  }
  else if (action === "open-day") { state.ui.calendarDay = target.dataset.date; state.ui.calendarView = "day"; save(); refresh(); }
  else if (action === "new-review") api.openModal("new-review");
  else if (action === "export-board") exportVisionBoard();
  else if (action === "print-report") window.print();
  else if (action === "request-notifications") requestNotifications();
  else if (action === "notify-summary") notifySummary();
  else if (action === "cloud-push") cloudPush();
  else if (action === "cloud-pull") cloudPull();
  else if (action === "cloud-logout") { localStorage.removeItem("visionboard_cloud_session"); toast("Sesión cerrada."); refresh(); }
}

async function handleExtSubmit(form) {
  const d = data();
  const type = form.dataset.extForm;
  const x = Object.fromEntries(new FormData(form).entries());

  switch (type) {
    case "transaction":
      if (x.editId) {
        const item = state.finances.entries.find(e => e.id === x.editId);
        if (item) Object.assign(item, { description: x.description.trim(), type: x.type, category: x.category, amount: Math.abs(Number(x.amount) || 0), date: x.date, note: x.note || "" });
      } else {
        state.finances.entries.push({ id: uid(), description: x.description.trim(), type: x.type, category: x.category, amount: Math.abs(Number(x.amount) || 0), date: x.date, note: x.note || "" });
      }
      break;
    case "budget":
      d.budgets.push({ id: uid(), category: x.category, limit: Math.abs(Number(x.limit) || 0), month: x.month });
      break;
    case "subscription":
      if (x.editId) {
        const item = d.subscriptions.find(s => s.id === x.editId);
        if (item) Object.assign(item, { name: x.name, amount: Math.abs(Number(x.amount) || 0), frequency: x.frequency, nextDate: x.nextDate, category: x.category });
      } else {
        d.subscriptions.push({ id: uid(), name: x.name, amount: Math.abs(Number(x.amount) || 0), frequency: x.frequency, nextDate: x.nextDate, category: x.category });
      }
      break;
    case "debt":
      if (x.editId) {
        const item = state.finances.debts.find(b => b.id === x.editId);
        if (item) Object.assign(item, { name: x.name, amount: Math.abs(Number(x.amount) || 0), note: x.note || "" });
      } else {
        state.finances.debts.push({ id: uid(), name: x.name, amount: Math.abs(Number(x.amount) || 0), note: x.note || "" });
      }
      break;
    case "event":
      d.calendar.push({ id: uid(), title: x.title, date: x.date, start: x.start, end: x.end, type: x.type, priority: x.priority, note: x.note || "" });
      break;
    case "course":
      if (x.editId) {
        const item = d.courses.find(c => c.id === x.editId);
        if (item) Object.assign(item, { name: x.name, provider: x.provider, dueDate: x.dueDate, hours: Number(x.hours) || 0, progress: Math.max(0, Math.min(100, Number(x.progress) || 0)), notes: x.notes || "" });
      } else {
        d.courses.push({ id: uid(), name: x.name, provider: x.provider, dueDate: x.dueDate, hours: Number(x.hours) || 0, progress: Math.max(0, Math.min(100, Number(x.progress) || 0)), notes: x.notes || "" });
      }
      break;
    case "study":
      d.studySessions.push({ id: uid(), courseId: x.courseId, date: x.date, minutes: Number(x.minutes) || 0, topic: x.topic, lesson: x.lesson });
      break;
    case "activity":
      d.activities.push({ id: uid(), type: x.type, date: x.date, minutes: Number(x.minutes) || 0, note: x.note });
      break;
    case "sleep":
      d.sleepLogs.push({ id: uid(), date: x.date, hours: Number(x.hours) || 0, quality: x.quality, note: x.note });
      break;
    case "journal":
      if (x.editId) {
        const item = d.journal.find(j => j.id === x.editId);
        if (item) Object.assign(item, { date: x.date, mood: x.mood, title: x.title, body: x.body, gratitude: x.gratitude });
      } else {
        d.journal.push({ id: uid(), date: x.date, mood: x.mood, title: x.title, body: x.body, gratitude: x.gratitude });
      }
      break;
    case "trip":
      if (x.editId) {
        const item = d.trips.find(t => t.id === x.editId);
        if (item) Object.assign(item, { destination: x.destination, startDate: x.startDate, endDate: x.endDate, budget: Number(x.budget) || 0, status: x.status, notes: x.notes });
      } else {
        d.trips.push({ id: uid(), destination: x.destination, startDate: x.startDate, endDate: x.endDate, budget: Number(x.budget) || 0, status: x.status, notes: x.notes });
      }
      break;
    case "milestone":
      if (x.editId) {
        const item = d.milestones.find(m => m.id === x.editId);
        if (item) Object.assign(item, { title: x.title, date: x.date, area: x.area, description: x.description });
      } else {
        d.milestones.push({ id: uid(), title: x.title, date: x.date, area: x.area, description: x.description });
      }
      break;
    case "quote":
      if (x.editId) {
        const item = d.visionBoard.quotes.find(q => q.id === x.editId);
        if (item) Object.assign(item, { text: x.text, category: x.category });
      } else {
        d.visionBoard.quotes.push({ id: uid(), text: x.text, category: x.category, order: (state.vision.images.length + d.visionBoard.quotes.length) });
      }
      break;
    case "edit-image": {
      const item = state.vision.images.find(img => img.id === x.imageId);
      if (item) {
        item.caption = (x.caption || "").trim();
        item.category = (x.customCategory || "").trim() || x.category || "Inspiración";
      }
      break;
    }
    case "habit-obstacle":
      d.habitReasons[x.date + "|" + x.habitId] = (x.reason || "").trim();
      break;
    case "goal-milestone":
      d.goalDetails[x.goalId] = d.goalDetails[x.goalId] || { milestones: [], subtasks: [], evidence: [] };
      d.goalDetails[x.goalId].milestones.push({ id: uid(), title: x.title, dueDate: x.dueDate, done: false });
      break;
    case "goal-subtask":
      d.goalDetails[x.goalId] = d.goalDetails[x.goalId] || { milestones: [], subtasks: [], evidence: [] };
      d.goalDetails[x.goalId].subtasks.push({ id: uid(), title: x.title, done: false });
      break;
    case "goal-evidence":
      if (!/^https?:\/\//i.test(x.url)) throw new Error("El enlace debe comenzar con https:// o http://");
      d.goalDetails[x.goalId] = d.goalDetails[x.goalId] || { milestones: [], subtasks: [], evidence: [] };
      d.goalDetails[x.goalId].evidence.push({ id: uid(), title: x.title, url: x.url });
      break;
    case "reward":
      d.habitRewards[x.habitId] = { reward: x.reward, days: Number(x.days) || 1 };
      break;
    case "firebase-config":
      localStorage.setItem("visionboard_firebase_config", JSON.stringify({
        apiKey: (x.apiKey || "").trim(),
        projectId: (x.projectId || "").trim(),
        authDomain: (x.authDomain || "").trim(),
        appId: (x.appId || "").trim()
      }));
      break;
    case "cloud-config":
      if (x.url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(x.url.trim())) {
        throw new Error("Usa la URL HTTPS de tu proyecto Supabase.");
      }
      localStorage.setItem("visionboard_cloud_config", JSON.stringify({ url: x.url.replace(/\/$/, ""), key: x.key.trim() }));
      break;
    case "cloud-auth":
      await cloudAuth(x.email, x.password, form.dataset.submitter || "signin");
      break;
    default:
      return false;
  }

  if (type !== "cloud-auth" && type !== "cloud-config" && type !== "firebase-config") {
    await api.save();
  }
  const back = $(".modal-backdrop:not(.confirm-backdrop)");
  if (back) back.remove();
  refresh();
  toast(type === "firebase-config" ? "Configuración Firebase guardada localmente." : "Registro guardado.");
  return true;
}

async function cloudAuth(email, password, mode) {
  const c = readCloudConfig();
  if (!c.url || !c.key) throw new Error("Guarda primero la URL y la anon key de Supabase.");
  const endpoint = mode === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
  const response = await fetch(c.url + endpoint, { method: "POST", headers: { "Content-Type": "application/json", "apikey": c.key }, body: JSON.stringify({ email, password }) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.msg || result.message || result.error_description || "No se pudo autenticar.");
  if (!result.access_token) { toast("Cuenta creada. Revisa tu correo para confirmar."); return; }
  localStorage.setItem("visionboard_cloud_session", JSON.stringify({ access_token: result.access_token, refresh_token: result.refresh_token, user: result.user, email: result.user?.email }));
  toast("Sesión iniciada.");
}

async function cloudRequest(method, path, body) {
  const c = readCloudConfig();
  const session = readSession();
  if (!c.url || !c.key || !session?.access_token) throw new Error("Configura Supabase e inicia sesión.");
  const response = await fetch(c.url + path, {
    method,
    headers: { "Content-Type": "application/json", "apikey": c.key, "Authorization": "Bearer " + session.access_token, "Prefer": "resolution=merge-duplicates,return=representation" },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text || "Error de sincronización.");
  return text ? JSON.parse(text) : null;
}

async function cloudPush() {
  try {
    const s = readSession();
    await cloudRequest("POST", "/rest/v1/visionboard_workspaces?on_conflict=user_id", { user_id: s.user.id, content: state, updated_at: new Date().toISOString() });
    toast("Datos locales enviados a la nube.");
  } catch (e) { toast(e.message, true); }
}

async function cloudPull() {
  try {
    const s = readSession();
    const rows = await cloudRequest("GET", "/rest/v1/visionboard_workspaces?user_id=eq." + encodeURIComponent(s.user.id) + "&select=content,updated_at");
    if (!rows || !rows.length) { toast("No hay datos guardados en la nube.", true); return; }
    const ok = await api.confirmDialog({
      title: "Descargar datos de la nube",
      message: "Los datos locales de este navegador serán reemplazados por la copia guardada en la nube. ¿Continuar?",
      confirmLabel: "Sí, reemplazar"
    });
    if (!ok) return;
    const incoming = rows[0].content;
    Object.keys(state).forEach(k => delete state[k]);
    Object.assign(state, incoming);
    await api.save();
    refresh();
    toast("Datos descargados desde la nube.");
  } catch (e) { toast(e.message, true); }
}

async function requestNotifications() {
  if (!("Notification" in window)) { toast("Este navegador no admite notificaciones.", true); return; }
  const permission = await Notification.requestPermission();
  data().notifications.enabled = permission === "granted";
  await api.save();
  toast(permission === "granted" ? "Notificaciones permitidas." : "No se concedió permiso para notificaciones.", permission !== "granted");
  refresh();
}

function notifySummary() {
  const items = dueReminders();
  const message = items.length ? items.length + " asuntos requieren tu atención." : "Tu agenda no tiene pendientes para hoy.";
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Vision Board 2027", { body: message, icon: "./favicon.svg" });
  } else {
    toast(message);
  }
}

async function addBoardImages(files) {
  const selected = Array.from(files || []).filter(file => file && file.type.startsWith("image/")).slice(0, 10);
  if (!selected.length) { toast("Selecciona al menos una fotografía.", true); return; }
  let added = 0;
  for (const file of selected) {
    try {
      const bmp = "createImageBitmap" in window
        ? await createImageBitmap(file)
        : await new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo leer la imagen.")); };
            img.src = url;
          });
      const scale = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
      if (bmp.close) bmp.close();
      state.vision.images.push({
        id: uid(), name: file.name, data: canvas.toDataURL("image/jpeg", 0.78),
        width: canvas.width, height: canvas.height, caption: "", category: "Inspiración",
        order: state.vision.images.length + data().visionBoard.quotes.length
      });
      added++;
    } catch (e) { toast("No se pudo cargar " + file.name + ": " + e.message, true); }
  }
  if (added) {
    await api.save();
    refresh();
    toast(added + " " + (added === 1 ? "fotografía añadida" : "fotografías añadidas") + " a tu visión.");
  }
}

let dragId = null;
document.addEventListener("dragstart", e => {
  const el = e.target.closest("[data-board-item],[data-board-quote]");
  if (!el) return;
  dragId = el.dataset.boardItem || el.dataset.boardQuote;
  el.classList.add("dragging");
  e.dataTransfer.setData("text/plain", dragId);
});
document.addEventListener("dragend", e => {
  const el = e.target.closest(".vision-tile,.vision-quote");
  if (el) el.classList.remove("dragging");
});
document.addEventListener("dragover", e => {
  if (e.target.closest(".vision-tile,.vision-quote")) e.preventDefault();
});
document.addEventListener("drop", e => {
  const target = e.target.closest(".vision-tile,.vision-quote");
  if (!target || !dragId) return;
  e.preventDefault();
  const to = target.dataset.boardItem || target.dataset.boardQuote;
  if (dragId === to) return;
  const all = data().visionBoard.quotes.concat(state.vision.images).sort((a, b) => (a.order || 0) - (b.order || 0));
  const from = all.findIndex(x => x.id === dragId);
  const dest = all.findIndex(x => x.id === to);
  if (from < 0 || dest < 0) return;
  const [moved] = all.splice(from, 1);
  all.splice(dest, 0, moved);
  all.forEach((x, i) => x.order = i);
  dragId = null;
  save();
  refresh();
});

document.addEventListener("click", async e => {
  if (visionCoachFlow.length) {
    const step = visionCoachFlow[visionCoachIndex];
    if (e.isTrusted && step && (step.dismissOnTargetClick || step.activate) && e.target.closest(step.selector)) {
      const current = visionCoachIndex;
      visionCoachTimer = setTimeout(() => showVisionCoachStep(current + 1), step.dismissOnTargetClick ? 520 : 220);
    }
  }

  const b = e.target.closest("[data-ext-action]");
  if (b) { handleExtAction(b.dataset.extAction, b); return; }

  const vFilter = e.target.closest("[data-ext-vision-filter]");
  if (vFilter) { state.ui.visionFilter = vFilter.dataset.extVisionFilter; save(); refresh(); return; }

  const gFilter = e.target.closest("[data-ext-goal-filter]");
  if (gFilter) { state.ui.goalFilter = gFilter.dataset.extGoalFilter; save(); refresh(); return; }

  const fFilter = e.target.closest("[data-ext-finance-filter]");
  if (fFilter) { state.ui.financeFilter = fFilter.dataset.extFinanceFilter; save(); refresh(); return; }

  const subToggle = e.target.closest("[data-ext-toggle-subtask]");
  if (subToggle) {
    const list = data().goalDetails[subToggle.dataset.extToggleSubtask]?.subtasks || [];
    const item = list.find(x => x.id === subToggle.dataset.id);
    if (item) {
      item.done = !item.done;
      const rect = subToggle.getBoundingClientRect();
      save();
      refresh();
      if (item.done) api.celebrate?.({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, true);
    }
    return;
  }

  const subDelete = e.target.closest("[data-ext-delete-subtask]");
  if (subDelete) {
    const list = data().goalDetails[subDelete.dataset.extDeleteSubtask]?.subtasks || [];
    const i = list.findIndex(x => x.id === subDelete.dataset.id);
    if (i >= 0) list.splice(i, 1);
    save();
    refresh();
    return;
  }

  const milestoneDelete = e.target.closest("[data-ext-delete-milestone]");
  if (milestoneDelete) {
    const list = data().goalDetails[milestoneDelete.dataset.extDeleteMilestone]?.milestones || [];
    const i = list.findIndex(x => x.id === milestoneDelete.dataset.id);
    if (i >= 0) list.splice(i, 1);
    save();
    refresh();
    return;
  }

  const evidence = e.target.closest("[data-ext-delete-evidence]");
  if (evidence) {
    const list = data().goalDetails[evidence.dataset.extDeleteEvidence]?.evidence || [];
    const i = list.findIndex(x => x.id === evidence.dataset.id);
    if (i >= 0) list.splice(i, 1);
    save();
    refresh();
    return;
  }

  const del = e.target.closest("[data-ext-delete]");
  if (del) {
    const key = del.dataset.extDelete;
    const id = del.dataset.id;
    const ok = await api.confirmDialog({
      title: "Eliminar registro",
      message: "¿Seguro que deseas eliminar este registro?",
      confirmLabel: "Eliminar"
    });
    if (ok) {
      const list = key === "entries" ? state.finances.entries : key === "debts" ? state.finances.debts : data()[key];
      if (Array.isArray(list)) {
        const index = list.findIndex(x => x.id === id);
        if (index >= 0) list.splice(index, 1);
      }
      save();
      refresh();
      toast("Registro eliminado.");
    }
    return;
  }

  const imageDel = e.target.closest("[data-ext-delete-image]");
  if (imageDel) { state.vision.images = state.vision.images.filter(x => x.id !== imageDel.dataset.extDeleteImage); save(); refresh(); return; }

  const quoteDel = e.target.closest("[data-ext-delete-quote]");
  if (quoteDel) { data().visionBoard.quotes = data().visionBoard.quotes.filter(x => x.id !== quoteDel.dataset.extDeleteQuote); save(); refresh(); return; }

  const toggle = e.target.closest("[data-ext-toggle-milestone]");
  if (toggle) {
    const list = data().goalDetails[toggle.dataset.extToggleMilestone]?.milestones || [];
    const item = list.find(x => x.id === toggle.dataset.id);
    if (item) {
      item.done = !item.done;
      const rect = toggle.getBoundingClientRect();
      save();
      refresh();
      if (item.done) api.celebrate?.({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
    return;
  }

  const skip = e.target.closest("[data-ext-skip]");
  if (skip) { openHabitObstacleModal(skip.dataset.extSkip, skip.dataset.date); return; }

  const habit = e.target.closest("[data-ext-habit]");
  if (habit) {
    const id = habit.dataset.extHabit;
    const date = habit.dataset.date;
    const logs = state.habitLogs[date] || [];
    const activate = !logs.includes(id);
    const rect = habit.getBoundingClientRect();
    if (activate) {
      state.habitLogs[date] = logs.concat(id);
      delete data().habitReasons[date + "|" + id];
    } else {
      state.habitLogs[date] = logs.filter(x => x !== id);
    }
    save();
    refresh();
    if (activate) api.celebrate?.({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, true);
    return;
  }

  const hm = e.target.closest("[data-ext-habit-month]");
  if (hm) {
    const p = (state.ui.habitMonth || "2027-01").split("-").map(Number);
    const dt = new Date(p[0], p[1] - 1 + Number(hm.dataset.extHabitMonth), 1);
    state.ui.habitMonth = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0");
    save();
    refresh();
    return;
  }

  const view = e.target.closest("[data-ext-calendar-view]");
  if (view) { state.ui.calendarView = view.dataset.extCalendarView; save(); refresh(); return; }

  const prevday = e.target.closest("[data-ext-cal-day]");
  if (prevday) {
    const date = new Date((state.ui.calendarDay || today()) + "T12:00:00");
    date.setDate(date.getDate() + Number(prevday.dataset.extCalDay));
    state.ui.calendarDay = localISO(date);
    save();
    refresh();
    return;
  }

  const cm = e.target.closest("[data-ext-cal-month]");
  if (cm) {
    const p = (state.ui.calendarMonth || monthKey(today())).split("-").map(Number);
    const dt = new Date(p[0], p[1] - 1 + Number(cm.dataset.extCalMonth), 1);
    state.ui.calendarMonth = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0");
    save();
    refresh();
    return;
  }

  const em = e.target.closest("[data-ext-month]");
  if (em) {
    const p = currentMonth().split("-").map(Number);
    const dt = new Date(p[0], p[1] - 1 + Number(em.dataset.extMonth), 1);
    setMonth(dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0"));
  }
});

document.addEventListener("submit", async e => {
  const form = e.target.closest("form[data-ext-form]");
  if (!form) return;
  e.preventDefault();
  form.dataset.submitter = e.submitter?.value || "signin";
  try { await handleExtSubmit(form); } catch (error) { toast(error.message || "No se pudo guardar el registro.", true); }
});

document.addEventListener("change", e => {
  const day = e.target.closest("[data-ext-select-day]");
  if (day) { state.ui.calendarDay = day.value; save(); refresh(); return; }

  const goal = e.target.closest("[data-ext-goal-progress]");
  if (goal) {
    const item = state.goals.find(x => x.id === goal.dataset.extGoalProgress);
    if (item) {
      const prev = Number(item.progress) || 0;
      item.progress = Number(goal.value);
      save();
      refresh();
      if (prev < 100 && item.progress >= 100) {
        toast("¡Objetivo completado al 100%!");
        api.celebrate?.();
      }
    }
    return;
  }

  const course = e.target.closest("[data-course-progress]");
  if (course) {
    const item = data().courses.find(x => x.id === course.dataset.courseProgress);
    if (item) {
      const prev = Number(item.progress) || 0;
      item.progress = Number(course.value);
      save();
      refresh();
      if (prev < 100 && item.progress >= 100) {
        toast("¡Curso completado al 100%!");
        api.celebrate?.();
      }
    }
    return;
  }

  if (e.target.id === "board-image-input" && e.target.files.length) {
    addBoardImages(e.target.files);
    e.target.value = "";
  }
});

document.addEventListener("dragover", e => {
  if (state.ui.page !== "vision") return;
  const content = $(".content");
  if (!content || !content.contains(e.target)) return;
  const types = Array.from(e.dataTransfer?.types || []);
  if (!types.includes("Files")) return;
  e.preventDefault();
  $(".vision-collection-card")?.classList.add("vision-drop-target");
});

document.addEventListener("dragleave", e => {
  const content = $(".content");
  if (!content || !e.relatedTarget || !content.contains(e.relatedTarget)) {
    $(".vision-collection-card")?.classList.remove("vision-drop-target");
  }
});

document.addEventListener("drop", async e => {
  if (state.ui.page !== "vision") return;
  const files = Array.from(e.dataTransfer?.files || []).filter(file => file.type && file.type.startsWith("image/"));
  if (!files.length) return;
  e.preventDefault();
  $(".vision-collection-card")?.classList.remove("vision-drop-target");
  await addBoardImages(files);
}, true);

document.addEventListener("paste", e => {
  if (state.ui.page !== "vision") return;
  const items = Array.from(e.clipboardData?.items || []);
  const files = items.filter(item => item.type.startsWith("image/")).map(item => item.getAsFile()).filter(Boolean);
  if (files.length) { e.preventDefault(); addBoardImages(files); }
});

document.addEventListener("keydown", e => {
  const zone = e.target.closest && e.target.closest("#vision-photo-dropzone");
  if (zone && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    $("#board-image-input")?.click();
  }
  if (e.key === "Escape") {
    if (visionCoachFlow.length) { closeVisionCoach(); return; }
    if ($(".vision-guide-overlay")) { closeVisionGuide(); }
  }
});

// Vuelve a renderizar ahora que todos los módulos extendidos están registrados
refresh();
})();