import {createRoot} from 'react-dom/client';
import {PhotoPlayer} from './vendor/src/player/PhotoPlayer';
import type {Photo} from './vendor/src/types';
import {loadAlbum} from '../collection-data';

const root = createRoot(document.getElementById('root')!);
const params = new URLSearchParams(location.search);
const introMode = params.get('intro') === '1' && params.get('album') === '640x480-2011-09-12' && parent !== window;
function ready() {
  if (introMode) parent.postMessage({type:'pixor-ready'}, location.origin);
}
const allowed = ['127.0.0.1', 'localhost', '[::1]', 'pixilation.org'];
function close(photoId = '') {
  root.render(null);
  if (parent !== window) parent.postMessage({type:'pixor-close', photoId}, location.origin);
  else location.href = '../';
}
let loading = false;
async function openAlbum() {
 if (loading) return;
 loading = true;
 root.render(<main className="system-state"><p role="status">Opening the album…</p><button onClick={() => close()}>Back to collection</button></main>);
 try {
  if (!allowed.includes(location.hostname)) throw Error('Unsupported host');
  const album = await loadAlbum(new URL('../', location.href), params.get('album') || '');
  const photos: Photo[] = album.frames.map((f, i) => ({
   id: String(f.id), thumbnailKey: f.src, displayKey: f.src, albumId: album.slug,
   width: f.width, height: f.height, orientation: f.width > f.height ? 'landscape' : f.width < f.height ? 'portrait' : 'square',
   sortPosition: i, albumSortPosition: i
  }));
  const initialIndex = Math.max(0, photos.findIndex(p => p.id === params.get('photo')));
  document.title = album.title + ' — Pixilation';
  root.render(<PhotoPlayer photos={photos} initialIndex={initialIndex} scope={{type:'year', year:album.date.slice(0,4)}} onClose={close} introMode={introMode} onReady={ready}/>);
 } catch {
  if (introMode) parent.postMessage({type:'pixor-unavailable'}, location.origin);
  root.render(<main className="system-state"><h1>Album unavailable</h1><p>The collection could not be opened.</p><button onClick={() => void openAlbum()}>Try again</button><button onClick={() => close()}>Back to collection</button></main>);
 } finally { loading = false; }
}
void openAlbum();
