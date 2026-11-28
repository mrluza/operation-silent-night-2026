import {readFile,writeFile} from 'node:fs/promises';
const dist=new URL('../dist/',import.meta.url);
const read=(name,encoding)=>readFile(new URL(name,dist),encoding);
const assets={};
for(const [file,mime] of Object.entries({'postal.png':'image/png','relay.pcap':'application/octet-stream','tramas.txt':'text/plain','esclusa.mjs':'text/javascript'})){
  assets[file]='data:'+mime+';base64,'+(await read('recursos/'+file)).toString('base64');
}
const css=await read('src/style.css','utf8');
let script='';
for(const file of ['build-info.mjs','mission.mjs','rex.mjs','arcade.js','visitor.js','scene.js','audio.js','main.js']){
  script+=(await read('src/'+file,'utf8')).replace(/^import .+;\r?\n/gm,'').replace(/^export /gm,'')+'\n';
}
let html=await read('index.html','utf8');
const dossier=(await read('dossier.html','utf8')).match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1]??'';
html=html.replace('</body>',()=>'<dialog id="local-dossier"><form method="dialog"><button>Cerrar dossier</button></form>'+dossier+'</dialog></body>');
html=html.replace(/<link rel="stylesheet" href="\.\/src\/style\.css[^"]*">/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module" src="\.\/src\/main\.js[^"]*"><\/script>/,()=>'<script type="module">const embeddedAssets='+JSON.stringify(assets)+';\n'+script+'</script>');
await writeFile(new URL('../Silent-Night.html',import.meta.url),html.replace(/\r\n/g,'\n'));
