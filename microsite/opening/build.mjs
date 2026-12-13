// Local-only adapter: reuse the accepted manifest, media references and dependencies.
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const {galleries}=JSON.parse(await fs.readFile(root+'dist/collection/collection.json','utf8'));
const sequence=galleries.find(g=>g.slug==='640x480-2011-09-12');
if(!sequence||sequence.title!=='Backstage, A Life In A Day'||sequence.frames.length!==363)throw Error('Accepted opening sequence not found');
await fs.mkdir(root+'dist/opening',{recursive:true});
await fs.writeFile(root+'dist/opening/sequence.json',JSON.stringify(sequence));
await build({entryPoints:[root+'microsite/opening/entry.tsx'],outfile:root+'dist/opening/index.js',bundle:true,minify:true,format:'esm',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'});
await fs.copyFile(root+'microsite/opening/bootstrap.js',root+'dist/opening/bootstrap.js');
await fs.copyFile(root+'microsite/index.html',root+'dist/index.html');
console.log('Local opening: 363 frames, original order, shared 100 ms playback clock.');
