export const messages = [
  'May your packets never drop,',
  'your keys remain private,',
  'and your curiosity never expire.',
  'Merry Christmas to the hackers, engineers, researchers',
  'and curious minds who refuse to stop learning.'
];
export const greeting = [messages.slice(0, 3).join(' '), messages.slice(3).join(' ')];
export const boot = [
  'ATLAS / POLAR BIOS v0.26       64K SYSTEM ROM',
  'POST ................. OK',
  'BOOT /dev/relay0 ...... READ ONLY',
  'Loading Boreal UNIX kernel 0.26 ........ OK',
  'Mounting /usr/solstice .................. OK',
  'RX: 90°00′ N / CARRIER DETECTED',
  'CLASSIFIED / SILENT NIGHT / 5 FRAGMENTS'
];
export const challenges = [
 {name:'Doble envoltura', level:'Inicial', brief:'Recupera la baliza alfanumérica de un mensaje codificado dos veces.', data:'53 55 4e 46 51 6b 56 53 52 77 3d 3d', hints:['Cada par representa un byte en base 16.','Lee los bytes como texto ASCII. El resultado acaba en ==.','Decodifica ese texto como Base64. Puedes usar hex y b64 en la consola.'], links:[]},
 {name:'Postal de hielo', level:'Básico', brief:'La postal incluye un mensaje que sobrevivió al transporte sin pérdida. Recupera la palabra escondida en el margen superior.', data:'Cabecera del relé · Canal R · fila 0 · 48 píxeles · MSB primero', hints:['Busca en los valores de color, no en el dibujo.','Conserva el bit menos significativo del rojo de los 48 primeros píxeles.','Agrupa en bytes de izquierda a derecha. El visor de píxeles muestra el canal rojo.'], links:['postal.png']},
 {name:'Eco en el cable', level:'Intermedio', brief:'Abre la captura sintética en Wireshark. Una confirmación de operador llegó entre telemetría y paquetes señuelo. Recupera su palabra de confirmación.', data:'Archivo Ethernet / IPv4 / UDP · el receptor polar registra en el puerto 2626.', hints:['Filtra por puerto UDP de destino 2626.','La trama válida tiene TYPE=ACK y CRC=OK.','En Wireshark expande Data o inspecciona los bytes ASCII de la trama. Envía el valor de WORD.'], links:['relay.pcap','tramas.txt']},
 {name:'La esclusa', level:'Avanzado', brief:'La esclusa usa un pequeño verificador de juguete. Lee su código y deduce qué palabra acepta.', data:'Entorno del verificador: Node.js. Entrada: una palabra de 6 letras ASCII mayúsculas.', hints:['Invierte las operaciones en orden inverso.','XOR se deshace aplicando la misma máscara.','Resta 3 a cada byte tras XOR y después invierte la secuencia.'], links:['esclusa.mjs']},
 {name:'Cinta de solsticio', level:'Experto', brief:'Concatena las iniciales de tus cuatro respuestas previas para obtener la clave. Aplica Vigenère inverso para recuperar la última palabra y ensamblar la transmisión.', data:'Alfabeto A–Z, A = 0. Cinta cifrada: AOYOBIPA', hints:['La clave tiene cuatro letras; se repite hasta la longitud de la cinta.','Para cada posición, calcula (cifra − clave + 26) módulo 26.','Puedes usar decrypt CINTA CLAVE en la consola.'], links:[]}
];
const answers = ['ICEBERG','AURORA','NORTH','WINTER','SOLSTICE'];
export function verify(index, value) {
  return typeof answers[index] === 'string' && answers[index] === value.trim().toUpperCase();
}
export function decrypt(cipher, key) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  cipher = cipher.toUpperCase();
  key = key.toUpperCase();
  if (!/^[A-Z]+$/.test(cipher) || !/^[A-Z]+$/.test(key)) return 'Usa dos palabras de A a Z.';
  return Array.from(cipher, (letter, i) => alphabet[(alphabet.indexOf(letter) - alphabet.indexOf(key[i % key.length]) + 26) % 26]).join('');
}
export const commandName = raw => (raw.trim().split(/\s+/)[0] ?? "").replace(/^\//,"").toLowerCase();
export function isRexCommand(raw) {return ["trex","dino"].includes(commandName(raw));}
export function command(raw, progress, build = "") {
  const [name = '', ...args] = raw.trim().split(/\s+/);
  switch (commandName(name)) {
    case 'help': return 'help · connect · whoami · santa · christmas · hex BYTES · b64 TEXTO · decrypt CIFRA CLAVE · clear · version\nHuella de mantenimiento detectada. Prueba dino.';
    case 'version': case 'build': return 'ATLAS shell '+build;
    case 'connect': return 'Relé polar conectado en la simulación. Canal RX local.';
    case 'whoami': return 'operator@boreal · UID 1225 · Atlas AI Labs';
    case 'santa': return '01001000 01001111 00100000 01001000 01001111\n... --- ... / .--. --- .-.. .- .-.';
    case 'christmas': return progress === 5 ? greeting.join('\n') : 'La transmisión aún está fragmentada. Vista directa disponible.';
    case 'decrypt': return decrypt(args[0] ?? '', args[1] ?? '');
    case 'hex': {
      const hex = args.join('');
      if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) return 'Uso: hex 41 42';
      return new TextDecoder().decode(Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16)));
    }
    case 'b64':
      try { return new TextDecoder().decode(Uint8Array.from(atob(args.join('')), c => c.charCodeAt(0))); }
      catch { return 'Base64 no válido.'; }
    case 'trex': case 'dino': return 'REX-26 / baliza de mantenimiento localizada. El minijuego está disponible en la consola web.';
    case 'uname': return 'Boreal UNIX / 1969 · /usr/solstice';
    case 'linux': return '1991 / Freax llamó a la puerta del relé.';
    case 'caesar': return 'URWDWH / Una rotación de tres posiciones.';
    case 'clear': return '';
    default: return name ? 'Comando desconocido. Escribe help.' : '';
  }
}
