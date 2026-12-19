// Reuse the real album player in its own document so its controls, instructions
// and styles remain identical to the collection player.
const intro = (window as any).pixilationIntro;

function mount() {
  if (!intro?.enabled) return;
  const opening = document.getElementById('opening-root')!;
  const frame = document.createElement('iframe');
  frame.id = 'opening-player';
  frame.title = 'Backstage, A Life In A Day — Intro player';
  frame.allow = 'fullscreen; clipboard-write';
  frame.referrerPolicy = 'no-referrer';
  frame.src = './player/index.html?v=' + __PLAYER_PAGE_VERSION__ + '&album=640x480-2011-09-12&intro=1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const onReduced = () => { if (reduced.matches) intro.finish('reduced-motion'); };
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') intro.finish('skip'); };
  const message = (event: MessageEvent) => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || !intro.enabled) return;
    if (event.data?.type === 'pixor-ready') {
      clearTimeout(intro.bootTimer);
      opening.querySelector('.opening-splash')?.remove();
      (opening.querySelector('.opening-skip') as HTMLButtonElement).hidden = true;
      frame.contentWindow?.focus();
    } else if (event.data?.type === 'pixor-close') intro.finish('skip');
    else if (event.data?.type === 'pixor-unavailable') intro.finish('unavailable');
  };
  const stop = () => {
    // Disposing the browsing context stops playback, requests and tutorial timers.
    frame.remove();
    reduced.removeEventListener('change', onReduced);
    removeEventListener('message', message);
    removeEventListener('keydown', escape);
    removeEventListener('pixilation-intro-stop', stop);
  };
  addEventListener('message', message);
  addEventListener('keydown', escape);
  addEventListener('pixilation-intro-stop', stop);
  reduced.addEventListener('change', onReduced);
  opening.append(frame);
}

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mount, {once:true});
else mount();
