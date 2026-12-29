# Vision Board 2027 (v3.0)

Aplicación web editorial de planificación anual, tablero visual, hábitos, finanzas personales y evolución integral. **100% en español**, optimizada para computadora, tablet y celular, y preparada como PWA (Progressive Web App) con arquitectura lista para **Firebase**.

---

## Novedades profesionales en la versión 3.0

- **Favicon e identidad vectorial (`favicon.svg` e `icon.svg`)**: Nuevo isotipo geométrico de inspiración editorial con monograma `V`, estrella de cuatro puntas (dirección/norte 2027) y adaptación automática a pestañas claras y oscuras.
- **Explicación inteligente en todos los botones (`.vb-tooltip`)**: Al dejar el puntero o enfocar con teclado cualquier botón, casilla, filtro, deslizador o ítem del menú, aparece un tooltip editorial explicando claramente qué hace y su atajo de teclado.
- **Motion graphics y micro-interacciones**:
  - Pantalla de arranque SVG animada (órbita punteada, trazado progresivo del monograma y destello dorado).
  - Hero principal con constelación orbital vectorial y **anillo circular SVG animado**.
  - Transiciones fluidas con **View Transitions API** (sin el desenfoque anterior al cambiar de pestaña).
  - **Contadores numéricos animados**, ilustraciones SVG flotantes en estados vacíos y efecto **spotlight** dorado reactivo al puntero en tarjetas.
  - **Celebración con partículas doradas** y sonido armónico opcional al completar tareas, hábitos, hitos o metas al 100%.
- **Modo Noche Editorial**: Alterna en un clic entre **Papel editorial** (claro) y **Noche editorial** (oscuro), respetando la preferencia del sistema.
- **Rueda de la Vida 2027**: Gráfico radar SVG interactivo de 8 dimensiones calculadas en tiempo real (Visión, Objetivos, Hábitos, Finanzas, Aprendizaje, Bienestar, Reflexión y Experiencias) en **Resumen** y **Mi evolución**.
- **Paleta de comandos y búsqueda global (`Ctrl+K` / `Cmd+K`)**: Salta al instante a cualquiera de los 19 módulos, busca metas/tareas/hábitos/diario/cursos y lanza acciones rápidas.
- **Estudio de Enfoque Pomodoro**: Temporizador flotante (`25 min`, `50 min`, `Pausa 5 min`) con anillo circular SVG, contador en la barra superior y registro automático en **Aprendizaje**.
- **Exportador de póster PNG de alta resolución (`2000 × 1400 px`)**: Genera un póster editorial con marcos Polaroid, cinta decorativa, proporción real de cada foto (sin deformar), frases y tu palabra del año.
- **Diálogos editoriales propios**: Se eliminaron `window.confirm()` y `window.prompt()` en favor de modales accesibles con cierre por `Escape`.
- **Correcciones clave y edición completa**:
  - **Finanzas 2.0**: Recupera la sección *Tu norte financiero y meta anual de ahorro*, agrega filtros por tipo (`Todos`, `Ingresos`, `Gastos`, `Ahorros`), alertas de presupuesto (`>85%` y `>100%`) y edición de movimientos, deudas y suscripciones.
  - **Objetivos anuales**: Recupera las 4 tarjetas KPI superiores, muestra descripciones, añade filtros por trimestre (`Todos`, `Q1`–`Q4`) y edición de metas.
  - **Planificador semanal**: Recupera las casillas de completado por tarea, resalte del día actual, botón *Esta semana* y tarjeta de *Prioridades altas de la semana*.
  - **Mi visión**: Filtros por categoría sobre el collage y editor modal de leyenda/categoría en fotos y frases.
  - **Revisión mensual**: Se corrigió el botón *Nueva revisión* para abrir su propio formulario en lugar del diario.

---

## Preparado para Firebase (y compatible con Supabase)

En el módulo **Cuenta y sincronización** tienes disponible la arquitectura unificada `window.VisionBoardCloud`:

1. **Local-First (activo por defecto)**: Tus datos se guardan en `IndexedDB` con espejo en `localStorage`. Compatibilidad 100% conservada con versiones anteriores (`DB_NAME: "VisionBoard2027"`).
2. **Firebase Auth + Cloud Firestore**: Incluye el formulario para guardar localmente tu configuración (`apiKey`, `projectId`, `authDomain`, `appId`) y la interfaz estándar `window.VisionBoardCloud.registerProvider("firebase", { push, pull })` lista para conectar cuando añadas el SDK de Firebase.
3. **Supabase (compatible)**: Conserva el conector opcional existente junto con `SUPABASE_SETUP.sql`.

---

## Estructura del proyecto

- `index.html` — Estructura base, metadatos Open Graph, favicon vectorial y pantalla de arranque animada.
- `favicon.svg` — Favicon vectorial adaptativo para pestañas de navegador.
- `icon.svg` — Isotipo vectorial de alta resolución para PWA.
- `manifest.json` — Manifiesto PWA con accesos directos (`shortcuts`).
- `sw.js` — Service Worker (`visionboard2027-v30`) tolerante a recursos binarios opcionales.
- `styles.css` — Sistema de diseño editorial, modo noche, tooltips, paleta `Ctrl+K`, Pomodoro y animaciones.
- `app.js` — Núcleo de estado, IndexedDB, tema, View Transitions, diálogos de confirmación y modales base.
- `features.js` — Módulos extendidos unificados, tutorial interactivo, exportador PNG Pro y arquitectura cloud.
- `pro-enhancements.js` — Motor de tooltips explicativos, motion graphics, Rueda de la Vida 2027, `Ctrl+K` y Pomodoro.
- `SUPABASE_SETUP.sql` — Esquema SQL opcional con políticas RLS para Supabase.

> **Nota sobre iconos PNG**: Si subes esta carpeta a tu repositorio de GitHub (`https://github.com/SOMERITO/VisionBoard2027`), conserva los archivos binarios `icon-192.png` e `icon-512.png` existentes en la raíz del repositorio para compatibilidad completa con iOS y Android.

---

## Ejecutar localmente

No requiere compilación ni dependencias de npm. Desde la carpeta del proyecto ejecuta:

```bash
python -m http.server 8000
```

Y abre `http://localhost:8000` en tu navegador.