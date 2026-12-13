# PIXOR-02 — opening sequence

Authority: `/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`. Baseline: production `6d2cf35` / accepted microsite payload `cb2b01f`. Owner authorized production promotion after accepting the local sequence. The release enables the public hostname and adds only three exact public opening-file routes; Cloudflare, authentication and media configuration remain unchanged.

The existing manifest album `640x480-2011-09-12` is **Backstage, A Life In A Day**, September 2011, 363 frames. Its original ordered references and 640 × 480 proportions are retained. The adapter uses the existing `playerReducer` and `usePlaybackClock`: default 100 ms/frame, 10 fps, nominal duration 36.3 seconds. No separate playback engine or media assets were created.

The existing animated splash and typography play once first (4.9 seconds), using the existing MP4 rendition of the GIF. Its last image stays visible while Backstage buffers; the homepage retains its normal looping splash after the opening. The full-viewport black Backstage opening has one Skip Intro button (Escape also skips). Six decoded frames start playback; at most four image requests run concurrently and a rolling 24-frame window limits buffering. Decoded images are reused directly for display. The existing homepage prepares beneath the final frames; the last frame receives its full 100 ms interval before a 250 ms fade. Completion, Skip and failure dispose the player, image requests and timers. First-frame loading has a 10-second deadline; a stalled frame has a four-second deadline. Reduced motion, album/photo/hash links and history restoration bypass the intro. Native browser fullscreen is not forced without a user gesture.

## Existing QA

- Build: `node microsite/opening/build.mjs` adapts the already available `dist/collection/collection.json`; no extraction or media transfer.
- Start: `python3 ops/promotion/preview.py` uses the established NAS guard and permanent `http://127.0.0.1:18084/` runtime.
- Focused checks: `node ops/opening/check.mjs` and `node ops/opening/check-boundaries.mjs`.
- Runtime output stays in ignored `dist/`; evidence stays in ignored `ops/promotion/.local/pixor02-*.json`.
- Revert the experiment by rebuilding the baseline index from Git and removing the three local `/opening/` outputs; the protected app and original player require no rebuild.

## Measured acceptance

| Profile | Network | Splash starts | Backstage playback | Median / p95 interval |
| --- | --- | --- | --- | --- |
| Desktop, 1440 × 900 | 10 Mbps, 40 ms latency | 525 ms | 36,313 ms | 100 / 101 ms |
| Mobile, 390 × 844 | 4 Mbps, 150 ms latency | 1,031 ms | 36,304 ms | 100 / 101 ms |

Both runs displayed all 363 exact frame IDs in order; all 363 media URLs returned 200. Peak concurrent image requests: four. Final-frame duration: 101–102 ms. Splash-to-Backstage buffering: 639 ms desktop / 1,616 ms mobile; no blank loading screen. No page errors, skipped frames or unintended loop. Desktop/mobile proportions and black margins were visually reviewed; a grid-sizing crop was corrected and viewport bounds rechecked. The unchanged homepage animation and album player resume normally.

Skip/navigation, reduced motion, direct album/photo links, failed images, stalled buffering, missing module/manifest and protected-route authentication checks passed. Measurements are Chrome automation with network throttling, not physical iOS Safari or a guarantee for every connection.

## Hygiene and preservation

Phase 0 reclaimed **3,409,916 bytes**: the recovered staging payload, three obsolete test artifacts, merged release branch and 13 nonexistent-worktree registrations. Their indexes matched preserved commits; one otherwise unreferenced commit was retained under `archive/pre-pixor-02-b26dda5f6eb7`. Two existing unrelated worktrees, all other branches/history, credentials, media, permanent QA and verified NAS/B2 recovery checkpoints remain intact. No PIXOR temporary containers/volumes were present. The previous PIXAPP prototype and temporary config were already retired.

The pre-existing owner `AGENTS.md` framework-adoption edit is preserved and excluded from experiment commits. The owner-accepted independent media-recovery gap remains separate infrastructure debt. At this experiment's QA handoff, remove temporary screenshots/scripts, retain only the candidate, reusable QA output and compact verification/recovery receipts, and leave the requested preview available for owner review. After production closeout, stop the PIXOR preview, preserve its permanent workspace and remove only verified project-created staging.

## Production closeout — December 12, 2026 (Toronto)

Owner authorized: “push to production. close out git and local QA = clean up”. Deployed source `d3155ae970b437cc259d61be1ef0caf9bd93f952`, release `microsite-d3155ae`, public https://pixilation.org/. The protected application remains https://pixilation.org/full/ at its unchanged release and password-file hash.

Four new/changed public files plus Nginx configuration total 265,688 bytes; compressed package 67,873 bytes. Nine unchanged public files are linked to the retained prior release; no media copied. Only the three exact `/opening/` routes were added. No DNS, TLS, Cloudflare or media-policy changes. Origin and edge authentication/no-store checks passed. Live desktop/mobile runs both completed all 363 frames in order at 10 fps (36.311 / 36.310 seconds), after the 4.9-second splash; homepage album playback passed. Existing owner-confirmed signed-in `/full/` acceptance is reused because its application, authentication and route definitions are unchanged. Physical Safari remains unverified.

Rollback: restore `releases/microsite-d3155ae/nginx-before.conf` to `/etc/nginx/sites-available/pixilation.org`, run `nginx -t` and reload, then atomically repoint `/var/www/pixilation.org/microsite-current` to `/var/www/pixilation.org/releases/microsite-cb2b01f`. The first attempt exercised this rollback when a retiring Nginx worker answered too early; bounded reload readiness then passed. Keep both releases and their shared-file links.

Scoped deployment manifest, production checks and independently verified encrypted NAS/B2 release recovery receipt are retained in ignored `ops/promotion/.local/pixor02-*.json`. The unchanged application/configuration baseline also remains covered by snapshot `9469888997a1607c686dd05a7b6ad83b2470b024fe251244ed24bfe3720610eb`. The accepted independent-media-recovery gap remains infrastructure debt. The permanent QA output matches deployed files; the foreground PIXOR runtime is stopped at closeout. Preserve unrelated worktrees, services and media. Retire only this project's staging archive, helper and merged experiment branch. Owner framework instructions in `AGENTS.md` are preserved in a separate documentation commit.

## Landing-page update — December 13, 2026 (Toronto)

Scope: owner-requested landing-page copy/style updates, permanent local preview and Git push. Authority remains `/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`; QA testing was explicitly waived. No production promotion is included.

Current feature disposition: landing-page Unicode arrows are replaced with decorative, non-focusable SVGs using `currentColor`, including dynamically rendered album links. The header brand link is removed at the owner's request; Intro still links to `#splash`. Desktop navigation retains its right alignment and spacing; at widths up to 600px, Intro / Story / Collection span the available header width. The prototype footer label is removed. Story headings, paragraphs, pronunciation and closing emphasis follow the supplied copy, retaining the camera image and collection link. Opening playback, album/player behavior, media references and protected routes are retained.

Preflight: clean `main` and fetched `origin/main` both at `b59362abe6d595f21de6f75bb8c54d692fe3ca0e`. The shared workflow receipt is `workflow-preflight-pixor-20261213T143059249877Z.json`; its legacy PIXOR probe addresses the protected application, so a supplementary read-only SSH inspection identified the public release as `/var/www/pixilation.org/releases/microsite-d3155ae`. Source and local preview matched its index SHA-256 `af1f2c9679cb2569e84cc0a17b1dfaec13e3331e503b8f32feefdcffd1c67ec7`. Local and deployed collection JSON, camera image and splash video hashes also matched. No content refresh was necessary.

For this static HTML/CSS/inline-script change, copy only `microsite/index.html` to `dist/index.html`, preserving the existing player, opening bundle and media. Start with `python3 ops/promotion/preview.py` at `http://127.0.0.1:18084/`. No dependency installation, application rebuild, automated tests or browser QA were performed; this is not release acceptance evidence. Production remains `microsite-d3155ae`; a later promotion requires the existing deployment identity gate and release authorization.
