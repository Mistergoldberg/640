# Pixilation.org live index audit — December 14, 2026

Scope: the public homepage, opening sequence, public album player, their Git/build workflow, and anonymous protection of the separate archive. Read-only production inspection; no fixes, deployment, publication, authentication changes or media migration. Authority: `/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`; canonical workspace resolved through the portfolio registry. Historical archive audits are not treated as acceptance of this microsite.

## Assessment

The public site serves the intended source and its core browsing/player surfaces work. The strongest gaps are failure recovery, browser Forward restoration, and a build/CI workflow that does not cover the public microsite. This audit found reproducible defects, but no evidence of an anonymous bypass of the sampled protected archive routes. It is not a comprehensive security or media-integrity certification.

## Verified source and architecture

- Repository: `Mistergoldberg/640`; branch `fix/landing-page-copy-and-arrows`; source `baa5df7d239980ce559db4be2138881d3d26f25e`.
- Remote refs fetched without merging. Source checkout clean, no stashes; branch matches its remote and is seven commits ahead of `origin/main` (`b59362a`). This report is the only intended tracked-file addition.
- Read-only SSH identified `/var/www/pixilation.org/releases/microsite-baa5df7` as the public release. Public HTTP and origin homepage bytes match the source hash below. Origin player, opening bundle and collection hashes match the recorded release and local assets.
- `microsite/index.html`: static HTML, accumulated inline CSS and vanilla JavaScript for the story, navigation, album carousel, filtering, dialog and history.
- `microsite/opening/bootstrap.js` and `microsite/opening/entry.tsx`: splash followed by a React sequence adapter, reusing the player reducer/clock. Four simultaneous image loads, 24-frame lookahead, failure deadlines and cleanup are explicit.
- `microsite/player/entry.tsx` and `vendor/src/`: React 18/TypeScript player in an iframe, adapted from the archive. The deliberate fork removes music/rotation and retains playback, help, sharing and frame navigation. Provenance is recorded in `microsite/player/provenance.json`.
- `collection/collection.json`: 24 public albums, 8,746 frame references, five represented years (2003, 2009, 2011, 2012, 2023). These are distinct from the larger protected archive catalogue. No duplicate album slugs or invalid/nonpositive integer frame dimensions were found.
- Public collection photographs use existing `thesubversiveartist.com/wp-content/uploads/` URLs. Nginx serves the microsite through Cloudflare; `/full/` remains the separate authenticated archive. There is no public upload/backend service in this microsite.

## Confirmed findings

### 1. High priority: opening-bootstrap failure disables the collection

At `microsite/index.html:200`, the main script immediately dereferences `window.pixilationIntro.enabled`, then waits on `window.pixilationHomeReady`. Blocking only `/opening/bootstrap.js` in an isolated browser reproduces `Cannot read properties of undefined (reading 'enabled')`. The story remains visible, but zero albums load and “Opening the collection…” persists. The opening module's later failure handling cannot recover from this earlier dependency failure.

Make collection initialization independent of the optional opening bootstrap, with an idempotent fallback. Add a browser regression that blocks this exact request. This is a reproducible failure scenario, not a claim that the asset is currently unavailable.

### 2. Medium: browser Forward loses the album

Desktop and mobile viewport checks fail the Back/Forward round trip. Isolated reproduction: open an album, press Back, then Forward. Back correctly closes the dialog and clears the album query; Forward leaves the collection URL and closed dialog instead of restoring the album. `microsite/index.html:250–257` combines parent history changes with iframe navigation/removal; `releasePlayer()` removes `src` during history restoration. The iframe/history interaction needs correction and a regression test. Do not fix by removing share URLs or normal history support.

### 3. Medium: reduced-motion hero has no image fallback

The hero video at `microsite/index.html:140` uses `preload="none"` and has no poster. Reduced-motion handling deliberately skips playback (`:209`, `:244`). A clean reduced-motion browser shows `readyState=0`, video width zero and an empty poster while the album collection loads normally. Add a static poster so the camera illustration survives reduced motion, blocked autoplay and video failure. Preserve the reduced-motion bypass.

### 4. Medium: collection errors have no direct retry

Simulating HTTP 503 for `collection.json` produces the generic error at `microsite/index.html:350`, but no retry button. A hung fetch also has no explicit deadline. Introduce a bounded, user-triggered retry for the collection and player manifest loads; retain generic visitor-facing errors and avoid automatic retry loops.

### 5. High priority: the public site is outside the normal build/CI contract

`npm run build` builds the archive into `dist`, whereas the live public entry is `microsite/index.html`. The microsite has separate esbuild scripts; the opening build reads the ignored existing `dist/collection/collection.json`. The normal TypeScript configuration includes only `src`, and `.github/workflows/verify.yml` runs archive tests, not the microsite checks. Existing focused opening scripts are useful but not wired into CI; the boundary script also embeds a historical archive asset name.

The deployed commit has zero GitHub Actions runs. The workflow runs on PRs and pushes to `main`, while this release is on the feature branch. Fresh GitHub inspection reports both branches unprotected and an empty ruleset list. Recent deployment records explicitly distinguish owner-waived QA from file/HTTP health verification.

Add an explicit reproducible microsite build, its own output directory, a verified input-manifest source, typechecking and focused browser CI. Keep protected-archive builds separate. Deliberately reconcile the deployed branch with the release/main workflow and configure appropriate required checks. Do not overwrite the current preview with the archive build. The root README should lead with the current public microsite/runbook instead of the superseded December landing page.

### 6. Medium: dependency maintenance is overdue

Fresh `npm audit` reports **8 affected package entries: 2 critical, 3 high, 3 moderate**. Entries include Vitest/tinypool, Vite, esbuild, sharp and source-map-js. These are package/advisory classifications, not eight demonstrated production exploits. The public deployment is static; development servers, test APIs and image-processing libraries require separate exposure analysis. For example, the [Vitest advisory](https://github.com/advisories/GHSA-5xrq-8626-4rwp) depends on UI/API exposure or affected Windows use, and the [esbuild advisory](https://github.com/advisories/GHSA-67mh-4wv8-2f99) concerns its development server.

Upgrade the toolchain deliberately with lockfile and browser verification. Avoid an unreviewed `npm audit fix --force`, especially across Vitest major versions.

### 7. Lower priority: discoverability, accessibility and delivery

- `/robots.txt` and `/sitemap.xml` return authenticated 401 responses. The homepage has a title/description but no canonical or Open Graph tags. Supply public crawler metadata and share previews if public discovery is intended, while retaining archive authentication.
- Desktop Lighthouse snapshot: accessibility 100, best practices 100, SEO 83. Despite the scored accessibility result, its unscored label-content-name check flags 25 elements. Example: visible “Open album” versus accessible name “Open The Holy Land album”. Align visible and accessible labels; the score is not a complete accessibility signoff. No Lighthouse performance score was measured.
- The complete 1,390,269-byte uncompressed collection JSON is fetched with `cache:'no-store'` on the homepage and again for each new player document. Consider a small album index plus per-album manifests or verified reusable data/cache entries.
- Public script filenames are stable, while observed edge responses give JavaScript a four-hour cache lifetime. HTML/JSON have 60-second cache headers. Versioned bundle URLs would reduce mixed-release risk; preserve existing publication boundaries when implementing this.
- No CSP was observed on the public homepage response. The preview defines one, but that is not production enforcement. Review a production policy against the existing inline scripts/styles and media origins; no exploit was established by this absence.
- The opening intentionally takes about 41 seconds before loading delays. This run displayed first frame around 7.35 seconds and final frame around 43.55 seconds. Skip works. A remembered intro preference or explicit replay is a product option, not an assumed retirement decision.
- Consolidate layered CSS and isolate carousel/history/loading logic after regression coverage exists. Keep intentional differences between the copied public player and full archive explicit.

## Validation and limits

- Node `v24.12.0`, npm `11.6.2`; clean `npm ci` succeeded in a temporary dependency-only directory (123 packages). All 123 installed workspace packages also matched locked versions; no required package mismatch was found.
- `npm test`: **181 unit tests across 30 files plus 4 contract tests passed; zero failures/skips**. These principally protect the archive/shared source, not the public fork.
- Strict TypeScript with unused-local/parameter checks passed for the normal app. Additional strict typechecking of both microsite entry points and their dependencies passed.
- Public player and opening bundles rebuilt into temporary output and matched deployed bytes exactly. This used the clean-installed esbuild with source resolution through the verified existing workspace dependencies; it is not a claim of a fully isolated fresh-checkout assembly.
- Archive Vite build passed into a temporary output directory with explicit source SHA; it did not overwrite `dist`. `npm run build` itself was not run because its destination is the existing microsite preview. Archive defaults: homepage autoplay off, seamless year segments on. Public player defines the same values; the separate opening sequence has its own enablement logic.
- Corrected focused live harness: **7 cases, 4 passed, 3 failed, zero skipped**. Passes: HTTP route/header observations, all 363 opening frames, Skip Intro, album deep link. Failures: desktop and mobile history round trips (same Forward defect), blocked-bootstrap recovery. An earlier harness used an incorrect player selector and was discarded; those timeouts are not product findings.
- Supplemental desktop/mobile smoke: **2 passed, zero failures/skips**. Both rendered 24 albums, filtered 2011 to 14 albums, opened an album and decoded a real 640 × 480 image without page errors; document width matched the 1440px/390px viewport. Combined focused browser checks: **6 passed, 3 failed, zero skipped**. Fault-injection and isolated history observations are retained separately. Real public media was used; the bootstrap and 503 failures were simulated locally in the browser. No production mutation occurred.
- Anonymous `/full/`, `/data/catalog.json`, `/full/data/catalog.json` and `/api/` returned 401 with `private, no-store`. No signed-in archive retest, physical iPhone/Safari test, complete 8,746-image availability/checksum/privacy audit, or recovery exercise was performed. Existing independently unverified media-recovery debt remains documented in `ops/promotion/infrastructure-debt.json`.

## Identity evidence

| Item | SHA-256 |
| --- | --- |
| Lockfile | `06855c41b52a3dc372a1f9e1dd003a51b7344450ecbc35e608ab4cdff237d2ee` |
| Homepage, source/origin/public response | `39996b0705ee5a3706fe2f3c530a008f8f264177dc2280d99af50b168c733298` |
| Public player, origin/rebuilt | `eea0f21cacfe8135f03c532597a0555f911ce341ac21c078ab08ce896bfac5b9` |
| Opening bundle, origin/rebuilt | `95598ef5a1f9bcc0dd6112cfcebe979bf5220aa6972aa89530e878b81e6814fb` |
| Collection, origin/local | `1b3ae54aa012f18d250d43edaab70559d445da0ecda3a08d678171ea18234235` |

Compact local evidence is retained in ignored `ops/promotion/.local/audit-2026-12-14/`. No application behavior was changed. Recommended order: startup/history/poster/retry fixes with microsite regressions; reproducible build/CI and dependency upgrades; metadata, accessibility labels and delivery improvements.
