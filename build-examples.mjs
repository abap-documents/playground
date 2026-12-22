import path from 'node:path';
import fs from 'node:fs';
import {build} from 'esbuild';
const dir = 'samples/node/output';
const init = fs.readFileSync(dir+'/init.mjs','utf8');
const start = init.indexOf('await import("./open-abap-core/_ddic.mjs")');
if (start < 0) throw new Error('Review generated imports');
const lines = init.slice(start).split('\n').filter(line => !line.includes('testclasses'));
const native = /^(http|https|net|tls|crypto|util|url|path|fs)$/;
await build({
  logLevel:'error',entryPoints:['examples.mjs'],bundle:true,format:'esm',platform:'browser',minify:true,keepNames:true,
  outfile:'public/examples.mjs',
  plugins:[{name:'browser-runtime',setup(b){
    b.onLoad({filter:/\/output\/init\.mjs$/},args=>({
      contents:lines.map(line=>line.replaceAll('%23','#')).join('\n'),resolveDir:args.path.slice(0,-9)
    }));
    b.onResolve({filter:/^zlib$/},()=>({path:process.cwd()+'/browser-zip.mjs'}));
    b.onResolve({filter:/%23/},args=>({path:path.resolve(args.resolveDir,decodeURIComponent(args.path))}));
    b.onResolve({filter:native},args=>({path:args.path,namespace:'unavailable'}));
    b.onLoad({filter:/.*/,namespace:'unavailable'},args=>({contents:'throw new Error("Unavailable: '+args.path+'");'}));
  }}]
});
const licenses=['open-abap-core.LICENSE','samples/LICENSE','html/LICENSE','public/runtime-license.txt'];
for (const name of ['buffer','base64-js','ieee754','fflate']) licenses.push('node_modules/'+name+'/LICENSE');
for (const name of ['abap-chart','abap-docx','abap-label','abap-pdf','abap-einvoice'])
  for (const file of ['LICENSE','LICENSES-THIRD-PARTY.txt']) licenses.push('samples/node/upstream/'+name+'/'+file);
fs.writeFileSync('public/notices.txt',licenses.map(f=>f+'\n'+fs.readFileSync(f,'utf8')).join('\n\n'));
