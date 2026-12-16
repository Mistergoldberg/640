export type Frame = {id: number | string; src: string; width: number; height: number; title?: string; alt?: string};
export type Album = {slug: string; title: string; date: string; cover: {src: string; alt?: string}; frames: Frame[]};
export type AlbumSummary = Omit<Album, 'frames'> & {frameCount: number; manifest: string};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const pending = new Map<string, Promise<unknown>>();
export async function readJson(url: URL): Promise<unknown> {
  const key = url.href;
  if (pending.has(key)) return pending.get(key)!;
  const request = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(url, {signal: controller.signal});
      if (!response.ok) throw new Error('Collection unavailable');
      const text = await response.text();
      if (text.length > 4 * 1024 * 1024) throw new Error('Collection too large');
      return JSON.parse(text) as unknown;
    } finally { clearTimeout(timeout); }
  })();
  pending.set(key, request);
  // Keep only concurrent work here. The browser caches immutable URLs; a malformed
  // response must not remain latched in memory after semantic validation fails.
  try { return await request; }
  finally { pending.delete(key); }
}

function validMedia(src: unknown, base: URL): src is string {
  if (typeof src !== 'string') return false;
  const url = new URL(src, base);
  return url.origin === base.origin || (url.origin === 'https://thesubversiveartist.com' && url.pathname.startsWith('/wp-content/uploads/'));
}

export async function loadCollectionIndex(base: URL): Promise<AlbumSummary[]> {
  const data = await readJson(new URL(__COLLECTION_INDEX__, base)) as {galleries?: AlbumSummary[]};
  if (!Array.isArray(data.galleries) || !data.galleries.length || data.galleries.length > 1000) throw new Error('Invalid collection');
  const seen = new Set<string>();
  for (const album of data.galleries) {
    if (!album || !slugPattern.test(album.slug) || seen.has(album.slug) ||
        typeof album.title !== 'string' || !album.title || !/^\d{4}-\d{2}(?:-\d{2})?$/.test(album.date) ||
        !Number.isSafeInteger(album.frameCount) || album.frameCount < 1 || album.frameCount > 100000 ||
        !validMedia(album.cover?.src, base) ||
        !new RegExp(`^collection/albums/${album.slug}-[a-f0-9]{16}\\.json$`).test(album.manifest)) throw new Error('Invalid album index');
    seen.add(album.slug);
  }
  return data.galleries;
}

export async function loadAlbum(base: URL, slug: string): Promise<Album> {
  const summary = (await loadCollectionIndex(base)).find(album => album.slug === slug);
  if (!summary) throw new Error('Album unavailable');
  const album = await readJson(new URL(summary.manifest, base)) as Album;
  if (!album || album.slug !== summary.slug || album.date !== summary.date || album.title !== summary.title ||
      !Array.isArray(album.frames) || album.frames.length !== summary.frameCount) throw new Error('Invalid album');
  const ids = new Set<string>();
  for (const frame of album.frames) {
    if (!frame || !['number', 'string'].includes(typeof frame.id) || !String(frame.id) || ids.has(String(frame.id)) ||
        !Number.isSafeInteger(frame.width) || frame.width < 1 || frame.width > 30000 ||
        !Number.isSafeInteger(frame.height) || frame.height < 1 || frame.height > 30000 || !validMedia(frame.src, base)) throw new Error('Invalid frame');
    ids.add(String(frame.id));
  }
  return album;
}
