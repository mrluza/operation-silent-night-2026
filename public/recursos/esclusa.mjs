// Atlas AI Labs / verificador de juguete, aislado del sistema.
const expected = [114, 111, 112, 118, 107, 125];
const word = process.argv[2] ?? '';
const transformed = [...word].reverse().map(char => (char.charCodeAt(0) + 3) ^ 39);
const accepted = /^[A-Z]{6}$/.test(word) && expected.every((byte, i) => byte === transformed[i]);
console.log(accepted ? 'Relé autorizado.' : 'La esclusa sigue sellada.');
process.exitCode = accepted ? 0 : 1;
