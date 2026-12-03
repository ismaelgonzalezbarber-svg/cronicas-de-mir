# Crónicas de MIR — Capítulo LXXVI

Proyecto web separado en index.html, style.css, game.js y models/.

Para probar en PC, abre una terminal en esta carpeta y ejecuta `python -m http.server 8000`. Abre http://localhost:8000. No abras index.html mediante file:// porque los modelos se cargan por HTTP. Requiere Internet para Three.js.

GitHub Pages: sube todos los archivos y la carpeta models a un repositorio, configura Pages desde la rama main y la raíz. Los modelos mayores de 25 MiB requieren git en lugar de la subida web. Comprueba las licencias de los modelos antes de publicar.

El guardado local mirWorld3D se conserva en el código, pero el navegador separa los datos por origen. La partida del HTML local no se transfiere automáticamente al nuevo sitio.
