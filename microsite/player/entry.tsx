import React from 'react';
import {createRoot} from 'react-dom/client';
import {PhotoPlayer} from './vendor/src/player/PhotoPlayer';
import type {Photo} from './vendor/src/types';

const root = createRoot(document.getElementById('root')!);
const params = new URLSearchParams(location.search);
const allowed = ['127.0.0.1', 'localhost', '[::1]', 'pixilation.org'];
function close(photoId = '') {
  root.render(null);
  if (parent !== window) parent.postMessage({type:'pixor-close', photoId}, location.origin);
  else location.href = '../';
}
(async () => {
 try {
  if (!allowed.includes(location.hostname)) throw Error('Unsupported host');
  const response = await fetch('../collection/collection.json', {cache:'no-store'});
  if (!response.ok) throw Error('Collection unavailable');
  const {galleries} = await response.json();
  const album = galleries.find((g: any) => g.slug === params.get('album'));
  if (!album?.frames.length) throw Error('Album unavailable');
  const photos: Photo[] = album.frames.map((f: any, i: number) => ({
   id: String(f.id), thumbnailKey: f.src, displayKey: f.src, albumId: album.slug,
   width: f.width, height: f.height, orientation: f.width > f.height ? 'landscape' : f.width < f.height ? 'portrait' : 'square',
   sortPosition: i, albumSortPosition: i
  }));
  const initialIndex = Math.max(0, photos.findIndex(p => p.id === params.get('photo')));
  document.title = album.title + ' — Pixilation';
  root.render(<PhotoPlayer photos={photos} initialIndex={initialIndex} scope={{type:'year', year:album.date.slice(0,4)}} onClose={close}/>);
 } catch {
  root.render(<main className="system-state"><h1>Album unavailable</h1><p>The collection could not be opened.</p><button onClick={() => close()}>Back to collection</button></main>);
 }
})();
