# Soluciones · Operation Silent Night

1. **Doble envoltura.** `hex 53 55 4e 46 51 6b 56 53 52 77 3d 3d` produce `SUNFQkVSRw==`. Pásalo a `b64` para obtener **ICEBERG**. Hexadecimal y Base64 representan bytes, sin clave.
2. **Postal de hielo.** Toma los 48 valores rojos de la fila 0 con el visor web o `node scripts/postal-values.mjs`. Aplica `valor & 1`, agrupa de ocho en ocho y lee cada byte con el bit más significativo primero. Los valores decimales 65, 85, 82, 79, 82 y 65 forman **AURORA**.
3. **Eco en el cable.** Abre `relay.pcap` en Wireshark y filtra con `udp.dstport == 2626`. Inspecciona Data en cada resultado. La trama 4 es el ACK con CRC de aplicación OK y aporta **NORTH**. El ACK de la trama 2 se dirige a otro puerto y la trama 3 declara CRC BAD. El volcado textual contiene los mismos bytes.
4. **La esclusa.** Aplica XOR 39 a las constantes del verificador y resta 3 a cada resultado. Los bytes forman RETNIW. Invierte el orden y obtienes **WINTER**. Prueba `node public/recursos/esclusa.mjs WINTER`. El ejercicio trata de invertir una transformación sobre una palabra ficticia.
5. **Cinta de solsticio.** Las iniciales recuperadas forman IANW. Repite la clave y resta letra a letra módulo 26. `decrypt AOYOBIPA IANW` da **SOLSTICE**. El quinto nodo completa el saludo.

## Señales secundarias

El comentario de HTML contiene un inodo de 1969. `uname` sigue esa ruta. `santa` devuelve «HO HO» en binario y «SOS / POLAR» en Morse. El PNG guarda una segunda pista en sus chunks de texto. `linux` alude a 1991 y `caesar` cifra ROTATE con un desplazamiento de tres posiciones.
