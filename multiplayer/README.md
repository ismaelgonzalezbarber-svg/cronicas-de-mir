# Crónicas de Mir — prototipo multijugador local
1. Actualiza el repositorio completo con GitHub Desktop (Pull origin).
2. Instala Node.js LTS si no lo tienes.
3. Ejecuta multiplayer/start-local.bat o node multiplayer/server.cjs desde la raíz.
4. Entra en http://localhost:8080, crea o recupera un personaje local.
5. Abre otra ventana privada del navegador en la misma dirección, crea otro personaje y entra.
Ambos personajes pueden verse y moverse en la misma zona. El servidor solo escucha en 127.0.0.1; no abrir puertos.
No requiere npm install. El juego sigue usando Internet para Three.js.
Fase 1: presencia local anónima, posiciones y animaciones básicas, sin chat ni cuentas. Los avatares remotos usan la apariencia modular, con figura provisional si falla su carga. Combate, criaturas, inventario, experiencia y guardado siguen siendo independientes en cada navegador. No usar en producción. GitHub Pages conserva el modo individual.
