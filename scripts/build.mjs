import {mkdir,cp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {buildInfo,buildLabel} from './build-id.mjs';
const stamp='?v='+buildInfo.id;
const root = new URL('../',import.meta.url);
const out = new URL('dist/',root);
await rm(out,{recursive:true,force:true});
await mkdir(new URL('src/',out),{recursive:true});
await cp(new URL('public/',root),out,{recursive:true});
for(const name of await readdir(new URL('src/',root))){
  const input=await readFile(new URL('src/'+name,root),'utf8');
  const isTypeScript=name.endsWith('.ts');
  const result=isTypeScript?stripTypeScriptTypes(input,{mode:'transform'}):input;
  await writeFile(new URL('src/'+name.replace(/\.ts$/,'.js'),out),result.replace(/(from '\.\/[^']+)'/g,(_,url)=>url+stamp+"'"));
}
const html=await readFile(new URL('index.html',root),'utf8');
await writeFile(new URL('index.html',out),html.replace('/src/main.ts','./src/main.js'+stamp).replace('./src/style.css','./src/style.css'+stamp).replace('<head>','<head><meta name="atlas-build" content="'+buildLabel+'">'));
await writeFile(new URL('src/build-info.mjs',out),'export const buildLabel='+JSON.stringify(buildLabel)+';'+String.fromCharCode(10));
await writeFile(new URL('.nojekyll',out),'');
console.log('Sitio estático listo en dist/.');
