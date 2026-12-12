// Use the existing canonical PIXOR dependency installation; no install required.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const pixor = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(pixor + '/package.json');
const {build} = require('esbuild');
const here = fileURLToPath(new URL('.', import.meta.url));
await build({entryPoints:[here+'entry.tsx'],outfile:here+'player.js',bundle:true,minify:true,format:'esm',jsx:'automatic',nodePaths:[pixor+'/node_modules'],define:{'process.env.NODE_ENV':'"production"','import.meta.env':JSON.stringify({BASE_URL:'./',VITE_HOMEPAGE_AUTOPLAYER:'0',VITE_SEAMLESS_YEAR_SEGMENTS:'1',PROD:true})},legalComments:'linked'});
