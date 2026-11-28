import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
const project=new URL('../',import.meta.url);
const inputs=['package.json','index.html','scripts/build.mjs','scripts/build-id.mjs','scripts/offline.mjs','terminal.mjs',
  ...['src/','public/','public/recursos/'].flatMap(dir=>readdirSync(new URL(dir,project),{withFileTypes:true})
    .filter(entry=>entry.isFile()).map(entry=>dir+entry.name))].sort();
const hash=createHash('sha256');
for(const path of inputs){
  const bytes=readFileSync(new URL(path,project));
  hash.update(path+'\0').update(/\.(png|pcap)$/.test(path)?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n')).update('\0');
}
const {version}=JSON.parse(readFileSync(new URL('package.json',project),'utf8'));
export const buildInfo={version,id:hash.digest('hex').slice(0,12)};
export const buildLabel='v'+buildInfo.version+' · build '+buildInfo.id;
