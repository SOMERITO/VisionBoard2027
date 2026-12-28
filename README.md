# Vision Board 2027

Aplicación personal de planificación, objetivos y evolución. Diseño editorial en español, adaptable a PC y celular.

## Módulos

- Resumen / Dashboard 2.0.
- Mi visión y tablero visual (fotos, frases, categorías, orden por arrastre y exportación PNG).
- Mi día ideal.
- Carrera y proyectos.
- Finanzas 2.0: ingresos, gastos, ahorros, categorías, presupuestos mensuales, deudas y suscripciones.
- Objetivos anuales: avance, hitos, subtareas y enlaces de evidencia.
- Planificador semanal y calendario mensual, semanal y diario.
- Hábitos: calendario de cumplimiento, estadísticas, rachas, metas semanales, recompensas y notas de obstáculos.
- Revisión mensual.
- Mi compromiso.
- Learning Center: cursos, progreso y sesiones de estudio.
- Bienestar: actividad y descanso (registro personal, no diagnóstico).
- Diario personal.
- Viajes y experiencias.
- Hitos y logros.
- My Evolution: balance de objetivos, hábitos, ahorro, formación y experiencias.
- Recordatorios: tareas vencidas, eventos y pagos pendientes.
- Cuenta y sincronización opcional con Supabase.

## Ejecutar localmente

No hay dependencias de compilación. Sirve la carpeta con un servidor local:

```bash
python -m http.server 8000
```

Abre http://localhost:8000. Para instalar la PWA y usar el service worker necesitas HTTPS o localhost.

## Almacenamiento y respaldos

La aplicación guarda el estado en IndexedDB y usa localStorage como respaldo secundario cuando el tamaño lo permite. Desde la barra superior puedes exportar e importar una copia JSON. Las imágenes del vision board se comprimen en el navegador antes de guardarse.

**Importante:** el almacenamiento local pertenece al perfil del navegador y dispositivo. Borrar los datos del navegador o cambiar de dispositivo puede hacer que no estén disponibles; conserva respaldos JSON.

## Activar GitHub Pages

En Settings → Pages, selecciona Deploy from a branch, rama `main`, carpeta `/(root)` y guarda. GitHub Pages publicará la web al finalizar el despliegue.

## Activar la sincronización con Supabase (opcional)

La integración está preparada, pero no está conectada hasta que configures tu proyecto y credenciales:

1. Crea un proyecto en Supabase.
2. Abre SQL Editor y ejecuta el archivo `SUPABASE_SETUP.sql`.
3. En Project Settings → API copia Project URL y la clave pública `anon` (no uses service_role).
4. En Vision Board abre Cuenta y sincronización y pega URL y anon key.
5. Crea una cuenta o inicia sesión.
6. Para subir el estado actual selecciona “Subir datos locales”. En otro dispositivo, inicia sesión y usa “Descargar datos de nube”.

La tabla usa Row Level Security y cada usuario solo puede leer o escribir su propia fila. La descarga de la nube reemplaza el estado local; exporta un respaldo antes de hacerlo. No hay sincronización automática en segundo plano ni resolución automática de conflictos.

## Notificaciones

El centro de recordatorios identifica pendientes al abrir la aplicación. Puedes habilitar notificaciones del navegador para mostrar un resumen manual. Las notificaciones push con la aplicación cerrada requieren un servicio push y backend que no forman parte de esta versión.

## Informes

Desde My Evolution usa Imprimir / Guardar como PDF y elige “Guardar como PDF” en el diálogo del navegador. El respaldo JSON conserva la información estructurada.

## Privacidad

La aplicación no envía datos a un servidor mientras no configures Supabase y ejecutes manualmente la sincronización. Diario, finanzas y bienestar son datos personales: protege el dispositivo y conserva copias de seguridad.
