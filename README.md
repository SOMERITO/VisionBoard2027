# Vision Board 2027

Aplicación web personal de planificación anual, en español y con estética editorial.

## Módulos

1. Mi visión
2. Mi día ideal
3. Carrera y proyectos
4. Finanzas
5. Objetivos anuales y trimestrales
6. Planificador semanal
7. Seguimiento de hábitos
8. Revisión mensual
9. Mi compromiso

## Ejecutar localmente

No requiere instalación de dependencias ni proceso de compilación. Abre el archivo index.html en un navegador o sirve la carpeta con un servidor estático.

Comando: python -m http.server 8000

Luego visita http://localhost:8000.

## Publicar con GitHub Pages

En GitHub, abre Settings > Pages, selecciona Deploy from a branch, elige main y la carpeta raíz. Guarda los cambios. Cuando Pages termine el despliegue, la web estará disponible en la URL que GitHub asigne al repositorio.

## Datos y privacidad

- La aplicación guarda los datos primero en IndexedDB (almacenamiento local del navegador).
- Mantiene una copia local de respaldo en localStorage cuando el tamaño lo permite.
- Incluye exportación e importación de respaldos JSON.
- Las fotografías se procesan en el navegador antes de guardarse.
- No hay inicio de sesión ni envío de datos a un servidor en esta versión.

## Arquitectura preparada para sincronización

La capa LocalFirstStore concentra las operaciones de lectura y escritura. Puede sustituirse o ampliarse con un adaptador de sincronización remota (por ejemplo, Supabase) sin cambiar los módulos de interfaz. La sincronización en la nube no está activada todavía y requiere configurar un servicio y sus credenciales.

## Aplicación instalable

Incluye manifest.json y un service worker para conservar el shell de la aplicación y permitir el uso sin conexión tras la primera carga. El service worker requiere HTTPS o localhost.
