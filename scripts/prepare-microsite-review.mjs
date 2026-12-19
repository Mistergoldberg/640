// Prepare reviewable local release deltas. This script has no network or deployment action.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root,'dist/microsite');
const evidence = path.join(root,'ops/promotion/.local/release-review');
const identity = JSON.parse(await fs.readFile(path.join(output,'build-identity.json')));
if(identity.schema !== 'pixor-microsite-build-v1') throw Error('Unexpected candidate');
const files = identity.artifacts.files;
for(const file of files) {
  if(!/^[A-Za-z0-9/._-]+$/.test(file.path) || file.path.split('/').includes('..')) throw Error('Unsafe public path');
  const bytes=await fs.readFile(path.join(output,file.path));
  if(bytes.length!==file.bytes || createHash('sha256').update(bytes).digest('hex')!==file.sha256) throw Error('Candidate artifact changed');
}
const deployed=JSON.parse(await fs.readFile(path.join(root,'ops/promotion/current-release.json')));
const baseline=deployed.release;
const oldFiles=[...new Set([...Object.keys(deployed.files),...deployed.retainedLegacyPaths])];
const names=new Set(files.map(f=>f.path));
const policy="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://thesubversiveartist.com; font-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; media-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
function location(url, file, legacy=false) {
  const cache=/-[a-f0-9]{16}\./.test(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=60, must-revalidate';
  const origin=legacy ? `/var/www/pixilation.org/releases/${baseline}` : '/var/www/pixilation.org/microsite-current';
  const serving=url==='/' ? `root ${origin};\n    try_files /index.html =404;` : `alias ${origin}/${file};`;
  return `location = ${url} {\n    auth_basic off;\n    ${serving}\n    add_header Cache-Control "${cache}" always;\n    add_header X-Content-Type-Options "nosniff" always;\n    add_header X-Frame-Options "SAMEORIGIN" always;\n    add_header Referrer-Policy "strict-origin-when-cross-origin" always;\n${file.endsWith('.html') && !legacy ? `    add_header Content-Security-Policy "${policy}" always;\n` : ''}}\n`;
}
let config='# PROPOSED ONLY. Replace the existing public location blocks after approved integration; do not append duplicate locations.\n# Protected archive, auth, TLS and all unrelated routing remain in the existing server block.\n';
config+=location('/','index.html');
for(const file of files) config+=location('/'+file.path,file.path);
// Old cached HTML can still request the retained release's fixed bundle names.
const retained=oldFiles.filter(name=>!names.has(name));
for(const name of retained) config+=location('/'+name,name,true);
await fs.mkdir(evidence,{recursive:true});
await fs.writeFile(path.join(evidence,'public-locations.proposed.conf'),config);
await fs.writeFile(path.join(evidence,'release-review.json'),JSON.stringify({status:'LOCAL_REVIEW_ONLY', source:identity.source, artifactTree:identity.artifacts.treeSha256,
  expectedProduction:{release:baseline,indexSha256:deployed.files['index.html'].sha256},
  publicFiles:files, retainedLegacyPaths:retained,
  approvalsRequired:['Owner visual acceptance','Production promotion and exact routing/security delta'],
  rollback:`Restore the saved pre-release Nginx configuration and atomically restore microsite-current to ${baseline}; validate/reload Nginx and verify public fingerprint and protected 401/no-store responses. Keep both releases.`,
  limitations:['Proposed configuration has not been installed or nginx-tested in production','Refresh the shared deployment identity record only after exact candidate approval','GitHub enforcement proposal is not active']},null,2)+'\n');
console.log('Prepared local release-review.json and public-locations.proposed.conf; no deployment performed.');
