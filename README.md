# OPERATION SILENT NIGHT — Christmas 2026

**Atlas AI Labs** · Experiencia navideña, terminal y cinco retos CTF locales.

## Jugar

- **Web sin instalación.** Abre `Silent-Night.html` en un navegador. Incluye los recursos de los retos y el sintetizador en el propio archivo. Usa **Iniciar operación** para jugar o **Ver felicitación** para acceder al final.
- **Terminal de Windows o Linux.** Con Node.js 24 o posterior, abre la carpeta del proyecto y ejecuta `node terminal.mjs`. Ejecuta `node terminal.mjs --help` para ver las opciones. Puedes responder con `submit PALABRA`, pedir una pista con `hint` o abrir la felicitación con `direct`. Los archivos de los retos se anuncian con sus rutas.
- **Accesibilidad.** La versión web admite teclado, controles de giro, arrastre con ratón y gestos táctiles. Empieza en silencio y respeta la preferencia de movimiento reducido. Los ajustes permanecen durante la página. El progreso se guarda en ese navegador si permite almacenamiento local.
- **Wireshark.** Abre `public/recursos/relay.pcap` como archivo existente. También se incluye un volcado hexadecimal accesible. Para inspeccionar los valores de la postal en la terminal puedes usar `node scripts/postal-values.mjs`.

## Desarrollo

Requisito de compilación y pruebas: Node.js 24+. No hay instalación de paquetes. Ejecuta los comandos desde esta carpeta.

```sh
node scripts/assets.mjs
node --test
node scripts/build.mjs
node scripts/offline.mjs
node scripts/serve.mjs
```

El servidor escucha en `http://127.0.0.1:4173/`. El último paso es opcional si abres el HTML autocontenido. `scripts/assets.mjs` regenera la postal y la captura de forma determinista. Para detener el servidor, pulsa Ctrl+C.

## GitHub Pages

Sube el contenido de esta carpeta a la raíz de un repositorio en GitHub, conservando la carpeta oculta `.github`. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**. El workflow ejecuta las pruebas, compila y publica `dist/` al actualizar `main`. También se puede disparar desde Actions. Los recursos usan rutas relativas para funcionar bajo la ruta del repositorio. El paquete de despliegue ya compilado se entrega por separado.

## Diseño y tecnología

El árbol usa una nube tridimensional determinista con proyección dependiente de profundidad. Canvas dibuja los glifos, la estrella, la nieve y la lluvia de caracteres. Un shader WebGL colorea los nodos por tramos y propaga una onda al recuperar un fragmento. Rendimiento reducido prescinde del dibujo GPU, baja la resolución efectiva y muestrea menos glifos. Cuando WebGL falla, Canvas conserva el árbol y permite jugar.

Web Audio sintetiza una progresión original de cuatro acordes, armónicos de campana, pulsos de arranque y un acorde de resolución. El botón de sonido activa y silencia el bus de audio. La postal es una ilustración procedimental y contiene evidencia binaria en el canal rojo.

La aplicación utiliza archivos locales y memoria de sesión en JavaScript. La consola interpreta un vocabulario cerrado de comandos. NODE y Puerto en los materiales identifican componentes ficticios o valores dentro de archivos de evidencia. La captura usa las redes de documentación IPv4.

- [Dossier histórico y referencias](public/dossier.html)
- [Soluciones de los retos](SOLUCIONES.md)
- [Dependencias y licencias](DEPENDENCIAS.md)

## REX-26

En la consola web, escribe `trex` o `dino` para abrir el minijuego. Usa Espacio, toca la pista o pulsa el botón para saltar. Lleva la baliza hasta el final y vuelve al relé sin perder el progreso de la misión.

El comando `version` muestra la versión y el identificador de la compilación. En Node.js también puedes usar `node terminal.mjs --version`.
