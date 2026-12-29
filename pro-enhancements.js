(() => {
"use strict";

/* ==========================================================================
   Vision Board 2027 · Mejoras Profesionales, Tooltips y Motion Graphics (v3.0)
   Incluye:
   - Sistema universal de tooltips explicativos al pasar el puntero.
   - Motion graphics: Hero orbital SVG, anillo animado, contadores,
     ilustraciones de estados vacíos, spotlight reactivo y celebraciones.
   - Gráfico interactivo "Rueda de la Vida 2027" (radar SVG de 8 ejes).
   - Paleta de comandos y búsqueda global (Ctrl+K / Cmd+K).
   - Estudio de enfoque Pomodoro con registro automático en Aprendizaje.
   ========================================================================== */

const api = window.VisionBoard;
if (!api) {
  console.error("El núcleo VisionBoard no está disponible para pro-enhancements.js.");
  return;
}

const esc = api.escapeHTML;
const icon = api.icon;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ==========================================================================
   1. Sistema Universal de Tooltips Explicativos al Pasar el Puntero
   ========================================================================== */

// Explicaciones detalladas para cada módulo de navegación
const NAV_TOOLTIPS = {
  inicio: ["Resumen", "Abre tu panel principal con tus indicadores, objetivos, agenda y la Rueda de la Vida 2027."],
  vision: ["Mi visión", "Diseña tu declaración anual, adjunta fotografías, filtra por categoría y exporta tu póster PNG."],
  ideal: ["Mi día ideal", "Describe cómo se ve un martes normal lleno de propósito, energía y equilibrio."],
  career: ["Carrera y proyectos", "Define tu gran meta profesional, tu visión a 10 años y tu ruta por trimestres."],
  finances: ["Finanzas 2.0", "Controla ingresos, gastos, presupuestos mensuales, deudas, suscripciones y meta anual de ahorro."],
  goals: ["Objetivos anuales", "Crea metas medibles, divídelas en hitos y subtareas, adjunta evidencias y actualiza tu progreso."],
  weekly: ["Planificador semanal", "Organiza tareas interactivas y bloques horarios de lunes a domingo con foco en prioridades altas."],
  habits: ["Seguimiento de hábitos", "Marca tus hábitos día a día, mide tus rachas actuales y define recompensas personales."],
  reviews: ["Revisión mensual", "Evalúa cada mes del 1 al 10 registrando logros, aprendizajes y ajustes para el siguiente ciclo."],
  commitment: ["Mi compromiso", "Guarda tu promesa personal para volver a leerla cuando necesites enfoque o motivación."],
  calendar: ["Calendario", "Alterna entre vista mensual, semanal y diaria para visualizar eventos y tareas juntos."],
  learning: ["Aprendizaje", "Gestiona tus cursos, habilidades y sesiones de estudio (compatible con el temporizador Pomodoro)."],
  wellness: ["Bienestar", "Registra tus sesiones de ejercicio, pausas activas y horas de sueño para cuidar tu energía."],
  journal: ["Diario personal", "Escribe reflexiones libres, registra tu estado de ánimo y cultiva un hábito de gratitud."],
  travel: ["Viajes y experiencias", "Planifica destinos y experiencias por vivir con fechas estimadas, estado y presupuesto."],
  milestones: ["Hitos y logros", "Conserva una línea de tiempo con los momentos y logros más significativos de tu año."],
  evolution: ["Mi evolución", "Visualiza tu balance anual, progreso por trimestre y tu gráfico de equilibrio integral."],
  sync: ["Cuenta y sincronización", "Gestiona tu almacenamiento local, respaldos JSON, integración futura con Firebase o Supabase."],
  notifications: ["Recordatorios", "Consulta tareas vencidas, eventos de hoy, suscripciones por pagar y metas por revisar."],
  more: ["Todos los espacios", "Abre el directorio completo con los 19 módulos de Vision Board 2027."]
};

// Explicaciones detalladas por atributo data-action
const ACTION_TOOLTIPS = {
  "toggle-sidebar": ["Menú lateral", "Plega o despliega la barra lateral para ganar más espacio de lectura en pantalla."],
  "toggle-theme": ["Cambiar tema", "Alterna entre el modo papel editorial (claro) y el modo noche editorial (oscuro)."],
  "command-palette": ["Buscar y comandos", "Abre el buscador global para navegar a cualquier módulo, encontrar datos o ejecutar acciones.", "Ctrl+K"],
  "toggle-focus": ["Estudio de enfoque", "Abre o cierra el temporizador Pomodoro (25/50/5 min) con anillo animado y aviso sonoro."],
  "open-guide": ["Guía paso a paso", "Inicia el tutorial interactivo con explicaciones guiadas para aprovechar toda la aplicación."],
  profile: ["Personalizar perfil", "Configura tu nombre, el año de planificación y si deseas activar los sonidos de celebración."],
  export: ["Exportar respaldo", "Descarga un archivo JSON completo con tus metas, finanzas, diario y fotografías."],
  import: ["Importar respaldo", "Carga un archivo JSON exportado anteriormente para restaurar toda tu información."],
  print: ["Imprimir o PDF", "Abre la vista de impresión limpia para imprimir el módulo actual o guardarlo como PDF."],
  "close-modal": ["Cerrar ventana", "Cierra este formulario sin guardar los cambios realizados.", "Esc"],
  "new-goal": ["Crear objetivo", "Abre el formulario para definir una nueva meta anual con área, trimestre, fecha y progreso."],
  "edit-goal": ["Editar objetivo", "Modifica el título, área, trimestre, fecha, porcentaje o descripción de esta meta."],
  "new-task": ["Nueva tarea", "Añade una acción concreta a tu planificador semanal con fecha, hora y prioridad."],
  "edit-task": ["Editar tarea", "Actualiza los detalles, fecha, hora o prioridad de esta tarea."],
  "new-habit": ["Nuevo hábito", "Crea una rutina diaria o semanal para registrar tu constancia y construir rachas."],
  "edit-habit": ["Editar hábito", "Modifica el nombre, la categoría o la meta semanal de días de este hábito."],
  "new-entry": ["Registrar movimiento", "Añade un nuevo ingreso, gasto o ahorro a tu registro financiero."],
  "new-debt": ["Añadir deuda", "Registra una deuda o compromiso pendiente para seguir el saldo total."],
  "new-review": ["Nueva revisión mensual", "Abre el formulario para evaluar tu mes, destacar logros y definir ajustes."],
  "edit-review": ["Editar revisión", "Actualiza la puntuación, logros, aprendizajes o ajustes de esta revisión mensual."],
  "edit-vision": ["Editar declaración", "Desplázate hasta el formulario completo para redactar tu visión, estándares y no negociables."],
  "open-vision-board": ["Ver tablero completo", "Abre tu collage visual a pantalla completa sin distracciones."],
  "close-vision-board": ["Cerrar vista completa", "Regresa a la vista de edición de tu tablero visual.", "Esc"],
  "close-vision-photo": ["Cerrar fotografía", "Cierra la vista ampliada de la imagen.", "Esc"],
  "preview-vision-image": ["Ampliar fotografía", "Toca para ver esta fotografía a pantalla completa con fondo difuminado."],
  "pick-vision-images": ["Adjuntar fotografías", "Abre el selector de archivos o galería para añadir una o varias imágenes al tablero."]
};

// Explicaciones detalladas por atributo data-ext-action
const EXT_ACTION_TOOLTIPS = {
  close: ["Cerrar ventana", "Cierra este cuadro de diálogo sin aplicar cambios.", "Esc"],
  "open-full-board": ["Ver vision board completo", "Visualiza todas tus fotografías y frases juntas en modo presentación a pantalla completa."],
  "close-full-board": ["Cerrar tablero", "Sale del modo presentación y regresa al editor.", "Esc"],
  "preview-vision-image": ["Ver fotografía completa", "Abre esta imagen en el visor ampliado de alta claridad."],
  "close-vision-image": ["Cerrar imagen", "Cierra la vista ampliada de la fotografía.", "Esc"],
  "shuffle-vision-photos": ["Mezclar fotografías", "Reordena aleatoriamente las fotos del collage con una animación suave. Las frases mantienen su lugar."],
  "open-vision-guide": ["Tutorial paso a paso", "Abre la guía interactiva para construir tu Vision Board y convertirlo en acciones."],
  "close-vision-guide": ["Cerrar tutorial", "Sale de la guía paso a paso y regresa a tu espacio.", "Esc"],
  "vision-guide-prev": ["Paso anterior", "Retrocede al paso previo de la guía interactiva."],
  "vision-guide-next": ["Siguiente paso", "Avanza al siguiente paso de la guía interactiva."],
  "vision-coach-next": ["Continuar", "Avanza al siguiente control destacado del acompañamiento guiado."],
  "vision-coach-activate": ["Ejecutar paso", "Pulsa automáticamente el botón señalado para abrir el siguiente paso."],
  "vision-coach-skip": ["Saltar paso", "Omite este campo o acción y continúa con el resto del recorrido."],
  "vision-coach-exit": ["Salir de la guía", "Finaliza el acompañamiento interactivo en cualquier momento."],
  "pick-vision-images": ["Adjuntar fotografías", "Selecciona una o varias imágenes desde tu galería, cámara o archivos. También puedes arrastrarlas o pegarlas con Ctrl+V."],
  "new-quote": ["Añadir frase", "Agrega una tarjeta tipográfica con una frase inspiradora para combinar con tus fotos."],
  "edit-quote": ["Editar frase", "Modifica el texto o la categoría de esta frase del tablero."],
  "categorize-image": ["Editar fotografía", "Añade o cambia la leyenda visible y la categoría de esta foto."],
  "export-board": ["Exportar póster PNG", "Genera y descarga un póster editorial en alta resolución con tus fotografías y frases."],
  "new-transaction": ["Nuevo movimiento", "Registra un ingreso, gasto o ahorro indicando categoría, importe y fecha."],
  "edit-transaction": ["Editar movimiento", "Modifica el concepto, tipo, categoría, importe o fecha de este movimiento."],
  "new-budget": ["Crear presupuesto", "Define un límite mensual de gasto para una categoría específica."],
  "new-debt": ["Añadir deuda", "Registra un compromiso o préstamo pendiente para tener visibilidad total."],
  "edit-debt": ["Editar deuda", "Actualiza el nombre, importe pendiente o nota de esta deuda."],
  "new-subscription": ["Nueva suscripción", "Añade un pago recurrente (internet, gimnasio, streaming) con su próxima fecha de cobro."],
  "edit-subscription": ["Editar suscripción", "Cambia el monto, frecuencia, categoría o próxima fecha de pago."],
  "new-event": ["Nuevo bloque de tiempo", "Agenda un evento o bloque con hora de inicio y fin en tu calendario."],
  "new-event-date": ["Crear evento en este día", "Abre el formulario preseleccionando esta fecha exacta del calendario."],
  "new-course": ["Añadir curso", "Registra un nuevo curso, libro o habilidad con tu fecha objetivo y progreso."],
  "edit-course": ["Editar curso", "Actualiza los datos, horas estimadas o porcentaje de avance de este curso."],
  "new-study": ["Registrar sesión de estudio", "Suma minutos dedicados a estudiar y guarda tu aprendizaje clave."],
  "new-activity": ["Registrar actividad", "Anota un entrenamiento, caminata, estiramiento o sesión de meditación."],
  "new-sleep": ["Registrar descanso", "Guarda tus horas de sueño y cómo percibiste la calidad al despertar."],
  "new-journal": ["Nueva entrada de diario", "Escribe una reflexión personal, tu estado de ánimo y algo por lo que agradeces hoy."],
  "edit-journal": ["Editar entrada", "Modifica el título, emoción, texto o nota de gratitud de esta entrada."],
  "new-trip": ["Añadir experiencia", "Guarda un destino, viaje o plan pendiente con su presupuesto estimado."],
  "edit-trip": ["Editar experiencia", "Actualiza las fechas, estado o presupuesto de este viaje o experiencia."],
  "new-milestone": ["Registrar hito", "Agrega un logro o momento memorable a tu línea de tiempo de 2027."],
  "edit-milestone": ["Editar hito", "Modifica el título, fecha, área o descripción de este hito."],
  "add-milestone": ["Añadir hito al objetivo", "Divide esta meta grande en un paso intermedio con fecha límite."],
  "add-subtask": ["Añadir acción", "Agrega una tarea rápida directamente ligada a este objetivo."],
  "add-evidence": ["Añadir evidencia", "Guarda un enlace (certificado, proyecto o recurso) que respalde el avance de esta meta."],
  "open-day": ["Ver agenda diaria", "Abre la vista detallada de este día con sus bloques horarios y tareas."],
  "print-report": ["Imprimir informe anual", "Prepara un reporte limpio de tu evolución anual listo para imprimir o guardar como PDF."],
  "request-notifications": ["Activar notificaciones", "Solicita permiso al navegador para mostrarte resúmenes locales de pendientes."],
  "notify-summary": ["Mostrar resumen de hoy", "Envía una notificación inmediata con la cantidad de pendientes que requieren tu atención."],
  "cloud-push": ["Subir datos locales", "Envía una copia actualizada de tu espacio local hacia tu cuenta configurada en la nube."],
  "cloud-pull": ["Descargar de la nube", "Reemplaza los datos locales por la última copia guardada en la nube (pedirá confirmación)."],
  "cloud-logout": ["Cerrar sesión", "Cierra tu sesión activa en este navegador sin borrar tus datos locales."]
};

// Función que resuelve dinámicamente el título, descripción y atajo de cualquier control
function resolveTooltip(el) {
  if (!el) return null;

  // 1. Atributos explícitos definidos directamente en el elemento
  if (el.dataset.tooltip) {
    return {
      title: el.dataset.tooltipTitle || el.getAttribute("aria-label") || el.textContent.trim().slice(0, 42) || "Acción",
      desc: el.dataset.tooltip,
      kbd: el.dataset.tooltipShortcut || ""
    };
  }

  // 2. Navegación lateral e inferior
  if (el.dataset.page && NAV_TOOLTIPS[el.dataset.page]) {
    const [title, desc] = NAV_TOOLTIPS[el.dataset.page];
    return { title, desc, kbd: "" };
  }

  // 3. Acciones principales data-action
  if (el.dataset.action && ACTION_TOOLTIPS[el.dataset.action]) {
    const [title, desc, kbd] = ACTION_TOOLTIPS[el.dataset.action];
    return { title, desc, kbd: kbd || "" };
  }

  // 4. Acciones extendidas data-ext-action
  if (el.dataset.extAction && EXT_ACTION_TOOLTIPS[el.dataset.extAction]) {
    const [title, desc, kbd] = EXT_ACTION_TOOLTIPS[el.dataset.extAction];
    return { title, desc, kbd: kbd || "" };
  }

  // 5. Controles contextuales dinámicos
  if (el.matches("[data-toggle-task]")) {
    const done = el.classList.contains("checked");
    return { title: done ? "Reabrir tarea" : "Completar tarea", desc: done ? "Marca esta tarea nuevamente como pendiente." : "Marca esta tarea como realizada y celebra tu avance." };
  }
  if (el.matches("[data-ext-toggle-milestone]")) {
    const done = el.classList.contains("checked");
    return { title: done ? "Reabrir hito" : "Completar hito", desc: done ? "Vuelve a marcar este hito como pendiente." : "Registra este hito como logrado dentro de tu objetivo." };
  }
  if (el.matches("[data-ext-toggle-subtask]")) {
    const done = el.classList.contains("checked");
    return { title: done ? "Reabrir acción" : "Completar acción", desc: done ? "Marca esta subtarea como pendiente." : "Completa esta acción vinculada a tu objetivo." };
  }
  if (el.matches("[data-ext-skip]")) {
    return { title: "Registrar obstáculo", desc: "Anota qué dificultó cumplir este hábito hoy para identificar patrones y mejorar." };
  }
  if (el.matches("[data-week-shift]")) {
    const v = el.dataset.weekShift;
    if (v === "reset") return { title: "Volver a esta semana", desc: "Regresa inmediatamente a la semana actual." };
    return { title: v === "-1" ? "Semana anterior" : "Semana siguiente", desc: "Desplaza el planificador semanal " + (v === "-1" ? "siete días atrás." : "siete días adelante.") };
  }
  if (el.matches("[data-ext-month], [data-ext-habit-month], [data-ext-cal-month], [data-month-shift]")) {
    const dir = Number(el.dataset.extMonth || el.dataset.extHabitMonth || el.dataset.extCalMonth || el.dataset.monthShift);
    return { title: dir < 0 ? "Mes anterior" : "Mes siguiente", desc: "Cambia el mes visualizado para consultar o registrar datos." };
  }
  if (el.matches("[data-ext-cal-day]")) {
    const delta = Number(el.dataset.extCalDay);
    return { title: delta < 0 ? "Retroceder" : "Avanzar", desc: Math.abs(delta) === 7 ? "Salta a la semana " + (delta < 0 ? "anterior." : "siguiente.") : "Muestra el día " + (delta < 0 ? "anterior." : "siguiente.") };
  }
  if (el.matches("[data-ext-calendar-view]")) {
    const map = { month: "Vista mensual", week: "Vista semanal", day: "Vista diaria" };
    return { title: map[el.dataset.extCalendarView] || "Cambiar vista", desc: "Cambia la forma en que se organiza tu calendario." };
  }
  if (el.matches("[data-ext-vision-filter]")) {
    return { title: "Filtrar collage", desc: "Muestra únicamente los elementos de la categoría «" + el.dataset.extVisionFilter + "»." };
  }
  if (el.matches("[data-ext-goal-filter]")) {
    return { title: "Filtrar por trimestre", desc: el.dataset.extGoalFilter === "Todos" ? "Muestra los objetivos de todo el año." : "Filtra únicamente las metas del trimestre " + el.dataset.extGoalFilter + "." };
  }
  if (el.matches("[data-ext-finance-filter]")) {
    const labels = { all: "Todos los movimientos", income: "Solo ingresos", expense: "Solo gastos", saving: "Solo ahorros" };
    return { title: labels[el.dataset.extFinanceFilter] || "Filtrar", desc: "Filtra la tabla inferior según el tipo de movimiento." };
  }
  if (el.matches("[data-ext-goal-progress], [data-goal-progress], [data-course-progress]")) {
    return { title: "Actualizar avance", desc: "Arrastra el deslizador para ajustar el porcentaje de progreso actual (de 0% a 100%)." };
  }
  if (el.matches("[data-remove-image], [data-ext-delete-image]")) {
    return { title: "Eliminar fotografía", desc: "Quita esta fotografía de tu tablero visual." };
  }
  if (el.matches("[data-ext-delete-quote]")) {
    return { title: "Eliminar frase", desc: "Quita esta tarjeta de frase de tu collage." };
  }
  if (el.matches("[data-delete-goal], [data-delete-task], [data-delete-habit], [data-delete-entry], [data-delete-debt], [data-delete-review], [data-ext-delete], [data-ext-delete-milestone], [data-ext-delete-subtask], [data-ext-delete-evidence]")) {
    return { title: "Eliminar", desc: "Elimina este elemento (los registros principales solicitan confirmación antes de borrarse)." };
  }
  if (el.matches("button[type='submit']")) {
    const text = el.textContent.trim();
    return { title: text || "Guardar", desc: "Guarda de forma inmediata la información de este formulario en tu dispositivo." };
  }
  if (el.matches("[data-focus-preset]")) {
    return { title: "Duración", desc: "Ajusta el temporizador a " + el.dataset.focusPreset + " minutos." };
  }
  if (el.matches("[data-focus-action='start']")) {
    return { title: "Iniciar / Pausar", desc: "Inicia o detiene la cuenta regresiva de tu bloque de enfoque." };
  }
  if (el.matches("[data-focus-action='reset']")) {
    return { title: "Reiniciar reloj", desc: "Devuelve el temporizador a la duración inicial seleccionada." };
  }
  if (el.matches("[data-focus-action='log']")) {
    return { title: "Registrar en Aprendizaje", desc: "Guarda los minutos enfocados como una nueva sesión dentro del módulo Aprendizaje." };
  }

  // 6. Respaldo general para cualquier otro botón con texto o aria-label
  const aria = el.getAttribute("aria-label") || el.getAttribute("title");
  if (aria) {
    return { title: aria, desc: "Pulsa para ejecutar esta acción." };
  }
  return null;
}

const TOOLTIP_SELECTOR = 'button, [role="button"], .board-add-button, input[type="range"], [data-tooltip], [data-ext-action], [data-action], [data-page]';
let tooltipEl = null;
let tooltipTimer = null;
let activeTooltipTarget = null;

function ensureTooltipEl() {
  if (tooltipEl) return tooltipEl;
  tooltipEl = document.createElement("div");
  tooltipEl.className = "vb-tooltip";
  tooltipEl.setAttribute("role", "tooltip");
  tooltipEl.innerHTML =
    '<div class="vb-tooltip-head"><span class="vb-tooltip-title"></span><kbd class="vb-tooltip-kbd" hidden></kbd></div>' +
    '<div class="vb-tooltip-desc"></div>' +
    '<span class="vb-tooltip-arrow"></span>';
  document.body.appendChild(tooltipEl);
  return tooltipEl;
}

function hideTooltip() {
  clearTimeout(tooltipTimer);
  activeTooltipTarget = null;
  if (tooltipEl) tooltipEl.classList.remove("is-visible");
}

function showTooltipFor(target) {
  if (!target || !target.isConnected) return;
  if (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
  const info = resolveTooltip(target);
  if (!info || !info.desc) return;

  // Desactiva momentáneamente el tooltip nativo para evitar duplicación
  if (target.hasAttribute("title") && !target.dataset.origTitle) {
    target.dataset.origTitle = target.getAttribute("title");
    target.removeAttribute("title");
  }

  const tip = ensureTooltipEl();
  tip.querySelector(".vb-tooltip-title").textContent = info.title;
  tip.querySelector(".vb-tooltip-desc").textContent = info.desc;
  const kbd = tip.querySelector(".vb-tooltip-kbd");
  if (info.kbd) {
    kbd.textContent = info.kbd;
    kbd.hidden = false;
  } else {
    kbd.hidden = true;
  }

  tip.style.left = "-9999px";
  tip.style.top = "-9999px";
  tip.classList.add("is-visible");

  const rect = target.getBoundingClientRect();
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  const margin = 10;

  // Posiciona preferentemente abajo, o arriba si no hay espacio
  let placement = "bottom";
  let top = rect.bottom + 10;
  if (top + th + margin > window.innerHeight && rect.top - th - 10 > margin) {
    placement = "top";
    top = rect.top - th - 10;
  }
  const centerX = rect.left + rect.width / 2;
  const left = Math.max(margin, Math.min(window.innerWidth - tw - margin, centerX - tw / 2));
  const arrowX = Math.max(14, Math.min(tw - 14, centerX - left));

  tip.dataset.placement = placement;
  tip.style.setProperty("--arrow-x", arrowX + "px");
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

function setupTooltipEngine() {
  document.addEventListener("pointerover", ev => {
    const target = ev.target.closest?.(TOOLTIP_SELECTOR);
    if (!target || target === activeTooltipTarget) return;
    hideTooltip();
    activeTooltipTarget = target;
    tooltipTimer = setTimeout(() => showTooltipFor(target), 140);
  });

  document.addEventListener("pointerout", ev => {
    if (!activeTooltipTarget) return;
    const related = ev.relatedTarget;
    if (!related || !activeTooltipTarget.contains(related)) hideTooltip();
  });

  document.addEventListener("focusin", ev => {
    const target = ev.target.closest?.(TOOLTIP_SELECTOR);
    if (!target || !target.matches(":focus-visible")) return;
    hideTooltip();
    activeTooltipTarget = target;
    tooltipTimer = setTimeout(() => showTooltipFor(target), 90);
  });

  document.addEventListener("focusout", hideTooltip);
  document.addEventListener("pointerdown", hideTooltip);
  document.addEventListener("scroll", hideTooltip, true);
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") hideTooltip(); });
}

/* ==========================================================================
   2. Motion Graphics, Spotlight, Contadores, Estados Vacíos y Celebraciones
   ========================================================================== */

// Celebración con partículas doradas y acorde armónico opcional
function playChime(soft = false) {
  const st = api.getState();
  if (st.ui?.soundEnabled === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = soft ? [523.25, 659.25] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.065;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(soft ? 0.045 : 0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.44);
    });
    setTimeout(() => ctx.close?.(), 900);
  } catch (e) {}
}

let confettiParticles = [];
let confettiRunning = false;
function launchCelebration(origin = null, soft = false) {
  playChime(soft);
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let canvas = $(".vb-confetti-canvas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "vb-confetti-canvas";
    document.body.appendChild(canvas);
  }
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const ox = origin ? origin.x : window.innerWidth / 2;
  const oy = origin ? origin.y : window.innerHeight * 0.38;
  const count = soft ? 18 : 42;
  const colors = ["#d4b475", "#ebd29d", "#7b9365", "#f4f1e9", "#b89558"];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = (soft ? 2.4 : 4.2) + Math.random() * (soft ? 3.2 : 5.2);
    confettiParticles.push({
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (soft ? 1.8 : 3.2),
      size: 3.5 + Math.random() * 4.5,
      color: colors[i % colors.length],
      life: 1,
      decay: 0.016 + Math.random() * 0.012,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.25
    });
  }

  if (confettiRunning) return;
  confettiRunning = true;

  const tick = () => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    confettiParticles = confettiParticles.filter(p => p.life > 0);
    confettiParticles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.rot += p.vrot;
      p.life -= p.decay;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    });
    if (confettiParticles.length) {
      requestAnimationFrame(tick);
    } else {
      confettiRunning = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };
  requestAnimationFrame(tick);
}

api.celebrate = launchCelebration;

// Ilustraciones SVG editoriales para estados vacíos
function getEmptyIllustration(text) {
  const t = String(text || "").toLowerCase();
  if (t.includes("foto") || t.includes("tablero") || t.includes("collage")) {
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="10" y="16" width="32" height="36" rx="4" transform="rotate(-6 26 34)"/><rect x="24" y="12" width="30" height="36" rx="4" fill="var(--paper-2)" transform="rotate(6 39 30)"/><circle cx="34" cy="24" r="3"/><path d="m26 40 9-9 10 9"/></svg>';
  }
  if (t.includes("meta") || t.includes("objetivo") || t.includes("hito")) {
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="32" cy="32" r="22" stroke-opacity="0.35"/><circle cx="32" cy="32" r="14" stroke-opacity="0.65"/><circle cx="32" cy="32" r="6"/><path d="M32 32 49 15m0 0h-7m7 0v7"/></svg>';
  }
  if (t.includes("dinero") || t.includes("movimiento") || t.includes("presupuesto") || t.includes("deuda") || t.includes("suscrip")) {
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="10" y="40" width="8" height="12" rx="2"/><rect x="24" y="30" width="8" height="22" rx="2"/><rect x="38" y="20" width="8" height="32" rx="2"/><path d="M12 28 28 18 46 12"/></svg>';
  }
  if (t.includes("diario") || t.includes("líneas") || t.includes("revisión")) {
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M16 12h24l10 10v30a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z"/><path d="M22 28h20M22 36h16M22 44h10"/></svg>';
  }
  return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="32" cy="32" r="18" stroke-dasharray="3 4"/><path d="M32 18 L34.8 27.2 L44 30 L34.8 32.8 L32 42 L29.2 32.8 L20 30 L29.2 27.2 Z" fill="currentColor" fill-opacity="0.18"/></svg>';
}

// Mejora visual del Hero Card con órbitas SVG y anillo circular animado
function enhanceHeroMotion() {
  const hero = $(".hero-card");
  if (!hero) return;
  if (!$(".hero-motion-bg", hero)) {
    const bg = document.createElement("div");
    bg.className = "hero-motion-bg";
    bg.setAttribute("aria-hidden", "true");
    bg.innerHTML =
      '<svg viewBox="0 0 400 400">' +
        '<g class="hero-orbit-slow">' +
          '<circle cx="200" cy="200" r="170" fill="none" stroke="#dfc287" stroke-width="1" stroke-dasharray="6 14"/>' +
          '<circle cx="200" cy="30" r="3.5" fill="#ebd29d"/>' +
          '<circle cx="370" cy="200" r="2.5" fill="#dfc287"/>' +
        '</g>' +
        '<g class="hero-orbit-rev">' +
          '<circle cx="200" cy="200" r="126" fill="none" stroke="#a6ba90" stroke-width="1" stroke-dasharray="3 9"/>' +
          '<circle cx="74" cy="200" r="3" fill="#a6ba90"/>' +
        '</g>' +
        '<circle cx="200" cy="200" r="82" fill="none" stroke="#dfc287" stroke-opacity="0.22" stroke-width="1"/>' +
      '</svg>';
    hero.prepend(bg);
  }

  const ring = $(".ring", hero);
  if (ring && !ring.classList.contains("has-svg-ring")) {
    const valEl = $(".ring-value", ring);
    const pct = Math.max(0, Math.min(100, api.averageGoalProgress()));
    const r = 52;
    const c = 2 * Math.PI * r;
    const targetOffset = c * (1 - pct / 100);
    ring.classList.add("has-svg-ring");
    ring.insertAdjacentHTML("afterbegin",
      '<svg class="hero-ring-svg" viewBox="0 0 124 124" aria-hidden="true">' +
        '<defs><linearGradient id="vbRingGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f2e1bc"/><stop offset="100%" stop-color="#b89558"/></linearGradient></defs>' +
        '<circle cx="62" cy="62" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="9"/>' +
        '<circle class="hero-ring-progress" cx="62" cy="62" r="' + r + '" fill="none" stroke="url(#vbRingGrad)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '"/>' +
      '</svg>'
    );
    const circle = $(".hero-ring-progress", ring);
    requestAnimationFrame(() => {
      if (circle) circle.style.strokeDashoffset = String(targetOffset);
    });
    if (valEl) valEl.textContent = pct + "%";
  }
}

// Contadores numéricos animados suaves al cambiar de página
function animateKPIs() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $$(".metric-value").forEach(el => {
    if (el.dataset.animated) return;
    el.dataset.animated = "1";
    const raw = el.textContent.trim();
    const match = raw.match(/^([^\d\-]*)(\-?\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const [, prefix, numStr, suffix] = match;
    if (suffix.includes("/")) return; // No animar fracciones como "2/5"
    const target = Number(numStr);
    if (!Number.isFinite(target) || target === 0) return;
    const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
    const startTime = performance.now();
    const duration = 560;
    const frame = now => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(frame);
      else el.textContent = raw;
    };
    requestAnimationFrame(frame);
  });
}

// Inserta ilustraciones vectoriales en estados vacíos
function enhanceEmptyStates() {
  $$(".empty").forEach(box => {
    if ($(".empty-graphic", box)) return;
    const title = $("strong", box)?.textContent || "";
    const graphic = document.createElement("div");
    graphic.className = "empty-graphic";
    graphic.setAttribute("aria-hidden", "true");
    graphic.innerHTML = getEmptyIllustration(title);
    box.prepend(graphic);
  });
}

// Efecto Spotlight dorado que sigue el puntero en tarjetas
function setupSpotlight() {
  document.addEventListener("pointermove", ev => {
    const surface = ev.target.closest?.(".spotlight-surface");
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    surface.style.setProperty("--mx", (ev.clientX - rect.left) + "px");
    surface.style.setProperty("--my", (ev.clientY - rect.top) + "px");
  }, { passive: true });
}

/* ==========================================================================
   3. Gráfico Interactivo SVG: "Rueda de la Vida 2027"
   ========================================================================== */
function computeLifeWheel() {
  const st = api.getState();
  const ext = st.extensions || {};
  const todayStr = api.today();
  const monthStr = todayStr.slice(0, 7);

  // 1. Visión: campos declarativos + imágenes/frases
  const visionFields = [st.vision.description, st.vision.word, st.vision.oneThing, st.vision.lessons, st.vision.standards, st.vision.nonNegotiables].filter(Boolean).length;
  const visionScore = Math.min(100, Math.round(visionFields * 11 + Math.min(34, ((st.vision.images?.length || 0) + (ext.visionBoard?.quotes?.length || 0)) * 6)));

  // 2. Objetivos: avance promedio
  const goalsScore = st.goals.length ? Math.round(api.averageGoalProgress()) : 0;

  // 3. Hábitos: cumplimiento de los últimos 7 días
  const habitsTotal = st.habits.length;
  let habitMarks = 0;
  for (let i = 0; i < 7; i++) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    habitMarks += (st.habitLogs[api.localISO(dt)] || []).length;
  }
  const habitScore = habitsTotal ? Math.min(100, Math.round(habitMarks / (habitsTotal * 7) * 100)) : 0;

  // 4. Finanzas: progreso hacia meta de ahorro o registro activo
  const tot = api.financeTotals();
  const finTarget = Number(st.finances.target) || 0;
  const finScore = finTarget > 0 && tot.savings > 0
    ? Math.min(100, Math.round(tot.savings / finTarget * 100))
    : Math.min(60, (st.finances.entries?.length || 0) * 15);

  // 5. Aprendizaje: meta mensual de 10 h (600 min)
  const studyMin = (ext.studySessions || []).filter(s => String(s.date).startsWith(monthStr)).reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const learningScore = Math.min(100, Math.round(studyMin / 600 * 100 + Math.min(20, (ext.courses?.length || 0) * 10)));

  // 6. Bienestar: actividades y registros de sueño del mes
  const acts = (ext.activities || []).filter(a => String(a.date).startsWith(monthStr)).length;
  const sleeps = (ext.sleepLogs || []).filter(a => String(a.date).startsWith(monthStr)).length;
  const wellnessScore = Math.min(100, Math.round(acts * 12 + sleeps * 10));

  // 7. Reflexión: diario + revisiones + compromiso
  const journalCount = (ext.journal || []).length;
  const revCount = (st.reviews || []).length;
  const reflectScore = Math.min(100, journalCount * 15 + revCount * 25 + (st.commitment ? 25 : 0));

  // 8. Experiencias y logros: viajes + hitos
  const expScore = Math.min(100, ((ext.trips || []).length * 20) + ((ext.milestones || []).length * 20));

  return [
    { label: "Visión", page: "vision", score: visionScore, tip: "Escribe tu declaración y añade fotografías o frases." },
    { label: "Objetivos", page: "goals", score: goalsScore, tip: "Crea metas anuales y avanza con hitos semanales." },
    { label: "Hábitos", page: "habits", score: habitScore, tip: "Registra tus hábitos diarios para elevar tu racha." },
    { label: "Finanzas", page: "finances", score: finScore, tip: "Registra movimientos y acerca tu ahorro a la meta anual." },
    { label: "Aprendizaje", page: "learning", score: learningScore, tip: "Suma sesiones de estudio o completa un bloque Pomodoro." },
    { label: "Bienestar", page: "wellness", score: wellnessScore, tip: "Anota tu movimiento físico y tus horas de sueño." },
    { label: "Reflexión", page: "journal", score: reflectScore, tip: "Escribe en tu diario, tu revisión mensual o tu compromiso." },
    { label: "Experiencias", page: "travel", score: expScore, tip: "Planifica un viaje o registra un hito en tu historia." }
  ];
}

function renderLifeWheel() {
  const slot = $("#life-wheel-slot");
  if (!slot) return;
  const axes = computeLifeWheel();
  const cx = 150, cy = 150, maxR = 104;
  const n = axes.length;
  const angleFor = i => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (r, i) => [cx + Math.cos(angleFor(i)) * r, cy + Math.sin(angleFor(i)) * r];

  const rings = [25, 50, 75, 100].map(level => {
    const r = (level / 100) * maxR;
    const pts = axes.map((_, i) => pt(r, i).join(",")).join(" ");
    return '<polygon points="' + pts + '" fill="none" stroke="var(--line-strong)" stroke-width="1" stroke-opacity="0.65"/>';
  }).join("");

  const spokes = axes.map((a, i) => {
    const [x, y] = pt(maxR, i);
    const [lx, ly] = pt(maxR + 24, i);
    return '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="var(--line)" stroke-width="1"/>' +
      '<text x="' + lx + '" y="' + ly + '" text-anchor="middle" dominant-baseline="middle" fill="var(--muted)" font-size="10" font-weight="600">' + esc(a.label) + '</text>';
  }).join("");

  const dataPts = axes.map((a, i) => pt(Math.max(8, a.score) / 100 * maxR, i));
  const poly = dataPts.map(p => p.join(",")).join(" ");
  const dots = dataPts.map(([x, y], i) =>
    '<circle class="life-wheel-dot" cx="' + x + '" cy="' + y + '" r="4.5" fill="var(--gold)" stroke="var(--paper-2)" stroke-width="2" data-page="' + axes[i].page + '" data-tooltip-title="' + esc(axes[i].label) + ' · ' + axes[i].score + '%" data-tooltip="' + esc(axes[i].tip + ' Haz clic para abrir el módulo.') + '"/>'
  ).join("");

  const lowest = axes.slice().sort((a, b) => a.score - b.score)[0];
  const avg = Math.round(axes.reduce((s, a) => s + a.score, 0) / axes.length);

  slot.innerHTML =
    '<section class="card spotlight-surface">' +
      api.cardTitle("Rueda de la Vida 2027", "EQUILIBRIO INTEGRAL · PROMEDIO " + avg + "%", '<span class="pill gold">8 dimensiones</span>') +
      '<div class="life-wheel-wrap">' +
        '<div class="life-wheel-svg-box">' +
          '<svg class="life-wheel-svg" viewBox="0 0 300 300" role="img" aria-label="Gráfico radar de equilibrio en 8 áreas de vida">' +
            rings + spokes +
            '<polygon class="life-wheel-poly" points="' + poly + '" fill="rgba(184, 149, 88, 0.24)" stroke="var(--gold)" stroke-width="2.2" stroke-linejoin="round"/>' +
            dots +
          '</svg>' +
        '</div>' +
        '<div>' +
          '<div class="life-wheel-legend">' +
            axes.map(a =>
              '<button type="button" class="life-wheel-item" data-page="' + a.page + '" data-tooltip-title="Ir a ' + esc(a.label) + '" data-tooltip="' + esc(a.tip) + '">' +
                '<div class="life-wheel-item-head"><span>' + esc(a.label) + '</span><strong>' + a.score + '%</strong></div>' +
                api.progressBar(a.score, a.score >= 70 ? "gold" : "") +
              '</button>'
            ).join("") +
          '</div>' +
          '<div class="life-wheel-tip"><strong>Oportunidad de enfoque:</strong> Tu área con mayor potencial de crecimiento hoy es <strong>' + esc(lowest.label) + ' (' + lowest.score + '%)</strong>. ' + esc(lowest.tip) + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
}

/* ==========================================================================
   4. Paleta de Comandos y Búsqueda Global (Ctrl+K / Cmd+K)
   ========================================================================== */
let cmdIndex = 0;
let cmdResults = [];

function buildCommandItems(query) {
  const q = String(query || "").trim().toLowerCase();
  const st = api.getState();
  const ext = st.extensions || {};
  const list = [];

  // Acciones rápidas
  const quickActions = [
    { group: "Acciones rápidas", title: "Crear nuevo objetivo", desc: "Añade una meta anual a tu plan", icon: "target", badge: "Crear", run: () => api.openModal("new-goal") },
    { group: "Acciones rápidas", title: "Añadir nueva tarea", desc: "Programa una acción concreta para esta semana", icon: "plus", badge: "Crear", run: () => api.openModal("new-task") },
    { group: "Acciones rápidas", title: "Registrar movimiento financiero", desc: "Anota un ingreso, gasto o ahorro", icon: "wallet", badge: "Finanzas", run: () => { api.navigate("finances"); setTimeout(() => $('[data-ext-action="new-transaction"]')?.click(), 60); } },
    { group: "Acciones rápidas", title: "Abrir temporizador Pomodoro", desc: "Inicia una sesión de enfoque de 25 o 50 minutos", icon: "timer", badge: "Enfoque", run: () => window.VisionBoardFocus.open() },
    { group: "Acciones rápidas", title: "Alternar modo claro / noche editorial", desc: "Cambia entre paleta papel y modo oscuro", icon: "moon", badge: "Tema", run: () => api.toggleTheme() },
    { group: "Acciones rápidas", title: "Abrir guía paso a paso", desc: "Inicia el tutorial interactivo de Vision Board 2027", icon: "help", badge: "Guía", run: () => window.VisionBoardExtensions?.openGuide?.(0) },
    { group: "Acciones rápidas", title: "Exportar respaldo JSON", desc: "Descarga una copia completa de tus datos", icon: "download", badge: "Respaldo", run: () => api.exportBackup() }
  ];

  // Módulos
  const modules = Object.keys(NAV_TOOLTIPS).map(id => ({
    group: "Ir a módulo",
    title: NAV_TOOLTIPS[id][0],
    desc: NAV_TOOLTIPS[id][1],
    icon: id === "inicio" ? "grid" : id === "vision" ? "sun" : id === "goals" ? "target" : id === "finances" ? "wallet" : id === "sync" ? "cloud" : "compass",
    badge: "Módulo",
    run: () => api.navigate(id)
  }));

  list.push(...quickActions, ...modules);

  // Datos reales del usuario
  if (q) {
    (st.goals || []).forEach(g => list.push({
      group: "Tus objetivos", title: g.title, desc: (g.area || "Personal") + " · " + (g.progress || 0) + "% de avance",
      icon: "target", badge: g.quarter || "Meta", run: () => api.navigate("goals")
    }));
    (st.tasks || []).forEach(t => list.push({
      group: "Tus tareas", title: t.title, desc: (t.done ? "Completada" : "Pendiente") + " · " + api.dateText(t.date),
      icon: "check", badge: t.priority || "Tarea", run: () => api.navigate("weekly")
    }));
    (st.habits || []).forEach(h => list.push({
      group: "Tus hábitos", title: h.name, desc: (h.category || "Personal") + " · meta " + (h.targetDays || 7) + " días/sem",
      icon: "flame", badge: "Hábito", run: () => api.navigate("habits")
    }));
    (ext.journal || []).forEach(j => list.push({
      group: "Tu diario", title: j.title || "Entrada personal", desc: api.dateText(j.date) + " · " + (j.mood || ""),
      icon: "feather", badge: "Diario", run: () => api.navigate("journal")
    }));
    (ext.courses || []).forEach(c => list.push({
      group: "Tus cursos", title: c.name, desc: (c.provider || "Estudio") + " · " + (c.progress || 0) + "%",
      icon: "book", badge: "Curso", run: () => api.navigate("learning")
    }));
  }

  return q
    ? list.filter(item => (item.title + " " + item.desc + " " + item.badge).toLowerCase().includes(q)).slice(0, 24)
    : list.slice(0, 14);
}

function renderCommandResults(query) {
  const container = $(".cmd-list");
  if (!container) return;
  cmdResults = buildCommandItems(query);
  cmdIndex = 0;

  if (!cmdResults.length) {
    container.innerHTML = '<div class="cmd-empty">No encontramos resultados para «' + esc(query) + '».</div>';
    return;
  }

  let lastGroup = "";
  container.innerHTML = cmdResults.map((item, idx) => {
    const header = item.group !== lastGroup ? '<div class="cmd-group-label">' + esc(item.group) + '</div>' : "";
    lastGroup = item.group;
    return header +
      '<button type="button" class="cmd-item ' + (idx === 0 ? "is-active" : "") + '" data-cmd-idx="' + idx + '">' +
        '<span class="cmd-item-icon">' + icon(item.icon) + '</span>' +
        '<span class="cmd-item-copy"><strong>' + esc(item.title) + '</strong><span>' + esc(item.desc) + '</span></span>' +
        '<span class="cmd-item-badge">' + esc(item.badge) + '</span>' +
      '</button>';
  }).join("");
}

function openCommandPalette() {
  if ($(".cmd-backdrop")) return;
  hideTooltip();
  const node = document.createElement("div");
  node.className = "cmd-backdrop";
  node.innerHTML =
    '<div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Paleta de comandos y búsqueda global">' +
      '<div class="cmd-search-row">' +
        icon("search") +
        '<input type="search" class="cmd-input" placeholder="Buscar módulos, metas, tareas, acciones..." aria-label="Buscar en Vision Board 2027">' +
        '<kbd class="cmd-esc">Esc</kbd>' +
      '</div>' +
      '<div class="cmd-list" role="listbox"></div>' +
      '<div class="cmd-foot"><span>↑↓ navegar · Enter abrir</span><span>Vision Board 2027 · Ctrl+K</span></div>' +
    '</div>';

  const close = () => node.remove();
  const runSelected = idx => {
    const item = cmdResults[idx];
    if (!item) return;
    close();
    item.run();
  };

  node.addEventListener("click", ev => {
    if (ev.target === node) { close(); return; }
    const btn = ev.target.closest("[data-cmd-idx]");
    if (btn) runSelected(Number(btn.dataset.cmdIdx));
  });

  const input = $(".cmd-input", node);
  input.addEventListener("input", () => renderCommandResults(input.value));
  input.addEventListener("keydown", ev => {
    if (ev.key === "Escape") { ev.preventDefault(); close(); return; }
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      cmdIndex = (cmdIndex + 1) % Math.max(1, cmdResults.length);
      updateCmdActive();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      cmdIndex = (cmdIndex - 1 + Math.max(1, cmdResults.length)) % Math.max(1, cmdResults.length);
      updateCmdActive();
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      runSelected(cmdIndex);
    }
  });

  const updateCmdActive = () => {
    $$(".cmd-item", node).forEach((el, i) => {
      el.classList.toggle("is-active", i === cmdIndex);
      if (i === cmdIndex) el.scrollIntoView({ block: "nearest" });
    });
  };

  document.body.appendChild(node);
  renderCommandResults("");
  input.focus();
}

window.VisionBoardCommand = { open: openCommandPalette };

/* ==========================================================================
   5. Estudio de Enfoque Pomodoro (Integrado con Aprendizaje)
   ========================================================================== */
const focusState = {
  open: false,
  running: false,
  presetMin: 25,
  remainingSec: 25 * 60,
  elapsedSec: 0,
  courseId: "",
  timerId: null
};

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function updateTopbarFocusBadge() {
  const btn = $(".focus-btn-top");
  if (!btn) return;
  btn.classList.toggle("is-running", focusState.running);
  let label = $(".focus-top-time", btn);
  if (focusState.running) {
    if (!label) {
      label = document.createElement("span");
      label.className = "focus-top-time";
      btn.appendChild(label);
    }
    label.textContent = formatClock(focusState.remainingSec);
  } else if (label) {
    label.remove();
  }
}

function renderFocusPopover() {
  let pop = $(".focus-popover");
  if (!focusState.open) {
    pop?.remove();
    return;
  }
  if (!pop) {
    pop = document.createElement("aside");
    pop.className = "focus-popover";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Temporizador de enfoque Pomodoro");
    document.body.appendChild(pop);
  }

  const total = focusState.presetMin * 60;
  const pct = total ? (1 - focusState.remainingSec / total) : 0;
  const r = 64;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(1, pct)));
  const courses = api.getState().extensions?.courses || [];

  pop.innerHTML =
    '<div class="focus-head"><strong>Estudio de Enfoque</strong><button type="button" class="modal-close" data-focus-action="close" aria-label="Cerrar temporizador" data-tooltip="Oculta este panel (el reloj seguirá contando si está activo).">×</button></div>' +
    '<div class="focus-presets">' +
      [[25, "25 min"], [50, "50 min"], [5, "Pausa 5m"]].map(([m, label]) =>
        '<button type="button" class="focus-preset ' + (focusState.presetMin === m ? "active" : "") + '" data-focus-preset="' + m + '">' + label + '</button>'
      ).join("") +
    '</div>' +
    '<div class="focus-clock-wrap">' +
      '<svg class="focus-clock-svg" viewBox="0 0 156 156">' +
        '<circle cx="78" cy="78" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="9"/>' +
        '<circle cx="78" cy="78" r="' + r + '" fill="none" stroke="var(--gold)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + offset + '" style="transition:stroke-dashoffset 600ms linear"/>' +
      '</svg>' +
      '<div class="focus-clock-time"><strong>' + formatClock(focusState.remainingSec) + '</strong><span>' + (focusState.presetMin === 5 ? "DESCANSO" : (focusState.running ? "ENFOCADO" : "LISTO")) + '</span></div>' +
    '</div>' +
    '<div class="focus-controls">' +
      '<button type="button" class="btn btn-small" data-focus-action="start">' + icon(focusState.running ? "pause" : "play") + ' ' + (focusState.running ? "Pausar" : "Iniciar") + '</button>' +
      '<button type="button" class="btn btn-secondary btn-small" data-focus-action="reset">' + icon("reset") + ' Reiniciar</button>' +
    '</div>' +
    '<select class="focus-target-select" data-focus-course aria-label="Curso vinculado">' +
      '<option value="">Estudio libre (sin curso vinculado)</option>' +
      courses.map(cItem => '<option value="' + esc(cItem.id) + '" ' + (focusState.courseId === cItem.id ? "selected" : "") + '>' + esc(cItem.name) + '</option>').join("") +
    '</select>' +
    (focusState.elapsedSec >= 60 ? '<button type="button" class="btn btn-secondary btn-small mt-12" style="width:100%" data-focus-action="log">Guardar ' + Math.round(focusState.elapsedSec / 60) + ' min en Aprendizaje</button>' : "");
}

function toggleFocusTimer() {
  if (focusState.running) {
    focusState.running = false;
    clearInterval(focusState.timerId);
    focusState.timerId = null;
  } else {
    focusState.running = true;
    focusState.timerId = setInterval(() => {
      if (focusState.remainingSec > 0) {
        focusState.remainingSec--;
        if (focusState.presetMin !== 5) focusState.elapsedSec++;
        updateTopbarFocusBadge();
        if (focusState.open) renderFocusPopover();
      } else {
        focusState.running = false;
        clearInterval(focusState.timerId);
        focusState.timerId = null;
        api.toast(focusState.presetMin === 5 ? "¡Descanso terminado! Listo para volver." : "¡Bloque de enfoque completado! Gran disciplina.");
        launchCelebration();
        updateTopbarFocusBadge();
        if (focusState.open) renderFocusPopover();
      }
    }, 1000);
  }
  updateTopbarFocusBadge();
  renderFocusPopover();
}

window.VisionBoardFocus = {
  open() { focusState.open = true; renderFocusPopover(); },
  toggle() { focusState.open = !focusState.open; renderFocusPopover(); },
  getTopbarState() { return { running: focusState.running, text: formatClock(focusState.remainingSec) }; }
};

document.addEventListener("click", async ev => {
  const preset = ev.target.closest("[data-focus-preset]");
  if (preset) {
    focusState.running = false;
    clearInterval(focusState.timerId);
    focusState.timerId = null;
    focusState.presetMin = Number(preset.dataset.focusPreset) || 25;
    focusState.remainingSec = focusState.presetMin * 60;
    updateTopbarFocusBadge();
    renderFocusPopover();
    return;
  }
  const act = ev.target.closest("[data-focus-action]");
  if (!act) return;
  const cmd = act.dataset.focusAction;
  if (cmd === "close") { focusState.open = false; renderFocusPopover(); }
  else if (cmd === "start") { toggleFocusTimer(); }
  else if (cmd === "reset") {
    focusState.running = false;
    clearInterval(focusState.timerId);
    focusState.timerId = null;
    focusState.remainingSec = focusState.presetMin * 60;
    focusState.elapsedSec = 0;
    updateTopbarFocusBadge();
    renderFocusPopover();
  } else if (cmd === "log") {
    const mins = Math.max(1, Math.round(focusState.elapsedSec / 60));
    const st = api.getState();
    st.extensions = st.extensions || {};
    st.extensions.studySessions = st.extensions.studySessions || [];
    st.extensions.studySessions.push({
      id: api.uid(),
      courseId: focusState.courseId,
      date: api.today(),
      minutes: mins,
      topic: "Sesión Pomodoro",
      lesson: "Registrada automáticamente desde el estudio de enfoque."
    });
    focusState.elapsedSec = 0;
    await api.save();
    api.toast("Sesión de " + mins + " minutos guardada en Aprendizaje.");
    renderFocusPopover();
    if (st.ui.page === "learning" || st.ui.page === "inicio" || st.ui.page === "evolution") api.render();
  }
});

document.addEventListener("change", ev => {
  if (ev.target.matches("[data-focus-course]")) {
    focusState.courseId = ev.target.value;
  }
});

// Atajo global Ctrl+K / Cmd+K
document.addEventListener("keydown", ev => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
    ev.preventDefault();
    if ($(".cmd-backdrop")) $(".cmd-backdrop").remove();
    else openCommandPalette();
  }
});

/* ==========================================================================
   6. Inicialización y Re-aplicación Tras Cada Renderizado
   ========================================================================== */
function applyEnhancements() {
  enhanceHeroMotion();
  enhanceEmptyStates();
  renderLifeWheel();
  animateKPIs();
  updateTopbarFocusBadge();
}

setupTooltipEngine();
setupSpotlight();
document.addEventListener("vb:rendered", applyEnhancements);
applyEnhancements();
})();