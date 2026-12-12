export function assetUrl(path: string): string { return new URL(path, location.href).href; }
export function mediaUrl(key: string): string {
 const url = new URL(key, location.href);
 if (!(url.origin === location.origin || (url.origin === 'https://thesubversiveartist.com' && url.pathname.startsWith('/wp-content/uploads/')))) throw new Error('Unexpected media URL');
 return url.href;
}
