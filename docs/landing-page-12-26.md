# Landing page 12-26

Requested 2026-12-07: use the supplied pink photographer illustration as the
desktop/mobile index hero, request credentials on click, skip QA, and push to Git
with commit message `landing page 12-26`. This change is source-only; production
deployment, NAS changes and credential changes are outside this request.

The canonical operating framework is
`/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`. That path was
unavailable during this work. No replacement framework was created.

## Feature register

- `public/landing/index.html` is a standalone, full-viewport landing page.
- `public/landing/hero.gif` is the supplied 2500 × 1563 image, copied unchanged
  from `Desktop/640x480/pixilation-landing-placement.gif`.
- Desktop retains the complete composition. Portrait screens enlarge and
  reposition it so the photographer and camera remain together. The image is
  bottom-aligned against the matching pink background.
- The whole hero is a keyboard-accessible link to `/?enter=1`. A normal document
  navigation lets the existing server-side Basic Auth challenge request
  credentials. Previously authenticated browsers may reuse cached credentials.
- The landing page loads no archive JavaScript, catalogue, music or diagnostics.
  The archive entry point and its optional flags remain intact. Existing
  year/photo/debug query URLs continue to reach the archive at the same URL.
- Authentication is enforced by Nginx, not by this static page. Local Vite
  preview does not provide authentication. Public media access is unchanged.

## Deployment integration

Vite copies `public/landing/` into `dist/landing/`. The application remains at
`dist/index.html`; the web server serves `dist/landing/index.html` for the bare
public root. Keeping these separate preserves archive URLs and the existing
archive build and acceptance entry point.

At a separately authorized deployment, merge
`ops/nginx/landing.conf.template` into the existing Pixilation HTTPS server
block. Use the verified current document root and replace the password-file
placeholder with the existing server-side password-file path. Reuse the
existing authentication realm as well if it differs from `Pixilation`.
Retain authentication for archive HTML, scripts, data and other currently
protected routes. Only the bare root and the two exact hero asset paths gain
public access; every nonempty root query goes through explicit Basic Auth.

The template is not active configuration and must not be installed with its
placeholder. A Git push alone does not activate the landing page or change the
server's current credential prompt. Before activation, retain the exact current
release pointer and Nginx configuration for rollback. Rollback restores that
configuration and release pointer without deleting releases or media.

## Validation status

No QA, dependency installation, tests, build or browser checks were run, per
the owner's request. No release artifact or live credential-flow verification
is claimed. The existing GitHub push workflow remains unchanged and may run
automatically. Production and NAS configuration were not modified.
