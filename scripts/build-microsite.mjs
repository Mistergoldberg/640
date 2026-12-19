import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'microsite');
const output = path.join(root, 'dist/microsite');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
const sourceCommit = git('rev-parse', 'HEAD');
if (process.env.VITE_BUILD_COMMIT && process.env.VITE_BUILD_COMMIT !== sourceCommit) throw Error('Build commit must match HEAD');
execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.microsite.json'], {cwd: root, stdio: 'inherit'});

// A fresh checkout has every public input. The protected archive dist is never an input.
const inputIdentity = JSON.parse(await fs.readFile(path.join(source, 'collection/source-identity.json')));
for (const [name, expected] of Object.entries(inputIdentity.files)) {
  if (path.basename(name) !== name || hash(await fs.readFile(path.join(source, 'collection', name))) !== expected) throw Error(`Public source input changed: ${name}; reconcile publication identity`);
}
const collection = JSON.parse(await fs.readFile(path.join(source, 'collection/collection.json')));
const slugs = new Set();
for (const album of collection.galleries) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(album.slug) || slugs.has(album.slug) || !album.frames?.length) throw Error('Invalid collection');
  slugs.add(album.slug);
  const ids = new Set();
  for (const frame of album.frames) {
    const url = new URL(frame.src);
    if (url.origin !== 'https://thesubversiveartist.com' || !url.pathname.startsWith('/wp-content/uploads/') ||
        !Number.isSafeInteger(frame.width) || frame.width <= 0 || !Number.isSafeInteger(frame.height) || frame.height <= 0 || ids.has(String(frame.id))) throw Error('Invalid frame');
    ids.add(String(frame.id));
  }
}
const opening = collection.galleries.find(album => album.slug === '640x480-2011-09-12');
if (!opening || opening.frames.length !== 363) throw Error('Opening contract changed');

// Only our generated subtree is disposable; leave the existing archive/runtime alone.
try {
  const previous = JSON.parse(await fs.readFile(path.join(output, 'build-identity.json')));
  if (previous.schema !== 'pixor-microsite-build-v1') throw Error('Unrecognized output directory');
  await fs.rm(output, {recursive: true});
} catch (error) { if (error.code !== 'ENOENT') throw error; }
await fs.mkdir(output, {recursive: true});
const files = [];
async function write(name, bytes) {
  await fs.mkdir(path.dirname(path.join(output, name)), {recursive: true});
  await fs.writeFile(path.join(output, name), bytes);
  files.push({path: name, bytes: Buffer.byteLength(bytes), sha256: hash(bytes)});
  return name;
}
async function versioned(name, bytes) {
  const extension = path.extname(name);
  return write(name.slice(0, -extension.length) + '-' + hash(bytes).slice(0, 16) + extension, bytes);
}
const summaries = [];
for (const {frames, ...album} of collection.galleries) {
  const manifest = await versioned(`collection/albums/${album.slug}.json`, JSON.stringify({...album, frames}));
  summaries.push({...album, frameCount: frames.length, manifest});
}
const indexPath = await versioned('collection/index.json', JSON.stringify({galleries: summaries}));
await versioned('opening/sequence.json', JSON.stringify(opening));
for (const name of ['collection/collection.json', 'collection/pretec.JPG', 'collection/pixilation-splash.mp4', 'collection/splash-poster.jpg', 'player/fonts/raleway-0.woff2', 'player/fonts/OFL.txt', 'favicon.svg']) await write(name, await fs.readFile(path.join(source, name)));
const defines = {
  'process.env.NODE_ENV': '"production"',
  'import.meta.env': JSON.stringify({BASE_URL:'./', VITE_HOMEPAGE_AUTOPLAYER:'0', VITE_SEAMLESS_YEAR_SEGMENTS:'1', PROD:true}),
  '__COLLECTION_INDEX__': JSON.stringify(indexPath)
};
async function bundle(entry, destination, extra = {}) {
  const result = await build({entryPoints:[path.join(source, entry)], outfile:path.join(output, destination), bundle:true, minify:true,
    format:'esm', jsx:'automatic', target:['es2020'], define:{...defines, ...extra}, legalComments:'inline', write:false});
  return versioned(destination, result.outputFiles[0].contents);
}
const playerJS = await bundle('player/entry.tsx', 'player/player.js');
const playerCSS = await versioned('player/styles.css', await fs.readFile(path.join(source, 'player/styles.css')));
const playerHTML = (await fs.readFile(path.join(source, 'player/index.html'), 'utf8'))
  .replace('./player.js', '../' + playerJS).replace('./styles.css', '../' + playerCSS);
await write('player/index.html', playerHTML);
const openingJS = await bundle('opening/entry.tsx', 'opening/index.js', {'__PLAYER_PAGE_VERSION__': JSON.stringify(hash(playerHTML).slice(0,16))});
const bootstrap = (await fs.readFile(path.join(source, 'opening/bootstrap.js'), 'utf8')).replace('__OPENING_MODULE__', JSON.stringify('./' + openingJS));
const bootstrapJS = await versioned('opening/bootstrap.js', bootstrap);
const homeJS = await bundle('home.js', 'home.js', {'__PLAYER_PAGE_VERSION__': JSON.stringify(hash(playerHTML).slice(0,16))});
const homeCSS = await versioned('styles.css', await fs.readFile(path.join(source, 'styles.css')));
const html = (await fs.readFile(path.join(source, 'index.html'), 'utf8'))
  .replace('./opening/bootstrap.js', './' + bootstrapJS).replace('./home.js', './' + homeJS).replace('./styles.css', './' + homeCSS);
await write('index.html', html);
await write('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /full/\nDisallow: /player/\nDisallow: /data/\nDisallow: /assets/\nDisallow: /media/\nSitemap: https://pixilation.org/sitemap.xml\n');
await write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://pixilation.org/</loc></url></urlset>\n');
const sourcePaths = git('ls-files', '--cached', '--others', '--exclude-standard', '--', 'microsite', 'scripts/build-microsite.mjs', 'package.json', 'package-lock.json', 'tsconfig.json', 'tsconfig.microsite.json', 'ops/promotion/preview.py', '.github/workflows/verify.yml').split('\n').filter(Boolean).sort();
const sourceFiles = await Promise.all(sourcePaths.map(async name => ({path:name, sha256:hash(await fs.readFile(path.join(root, name)))})));
files.sort((a,b) => a.path.localeCompare(b.path));
const identity = {schema:'pixor-microsite-build-v1', source:{commit:sourceCommit, dirty:!!git('status','--porcelain'), treeSha256:hash(JSON.stringify(sourceFiles)), files:sourceFiles},
  runtime:{node:process.version, npm:execFileSync('npm',['--version'],{encoding:'utf8'}).trim()},
  lockfileSha256:hash(await fs.readFile(path.join(root,'package-lock.json'))), inputs:inputIdentity,
  settings:{homepageAutoplayer:false,seamlessYearSegments:true,opening:'One splash cycle; Backstage browse/speed instructions once; interactive player at 100ms; reduced motion and deep links bypass'},
  collection:{albums:summaries.length, frames:collection.galleries.reduce((n,a)=>n+a.frames.length,0), index:indexPath},
  artifacts:{treeSha256:hash(JSON.stringify(files)), files}};
await fs.writeFile(path.join(output,'build-identity.json'), JSON.stringify(identity,null,2)+'\n');
console.log(`Microsite ${sourceCommit}${identity.source.dirty ? '-dirty' : ''}: ${files.length} files; ${identity.artifacts.treeSha256}`);
