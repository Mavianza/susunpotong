import {readFile,writeFile} from 'node:fs/promises';
const load = path => readFile(new URL('src/'+path,import.meta.url),'utf8');
const [html,css,core,app]=await Promise.all(['shell.html','style.css','core.mjs','app.mjs'].map(load));
await writeFile(new URL('index.html',import.meta.url),html.replace('/*STYLE*/',()=>css)
  .replace('/*SCRIPT*/',()=>core.replace(/^export /gm,'')+'\n'+app));
