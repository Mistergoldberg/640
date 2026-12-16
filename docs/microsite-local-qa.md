# Public microsite repair / local QA — December 15, 2026

Authority: `/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`, the sole workspace registry and `AGENTS.md`. Owner requested correction of the December 14 audit through local QA. The supplied START/CLOSE reference describes separate stages; this is START/development/acceptance preparation, not deployment or CLOSE authorization.

## Baseline and scope

Public production remains `microsite-baa5df7`, source `baa5df7d239980ce559db4be2138881d3d26f25e`. Fresh SSH hashes matched the audit for index, opening/player bundles and collection. The workflow preflight receipt is `workflow-preflight-pixor-20261216T023358717290Z.json` (UTC; December 15 Toronto); its historical probe addresses the protected archive, so the public identity was checked separately. The existing untracked audit report was preserved. No content refresh was needed and no WordPress synchronization policy applies to this static site.

Goal: fix startup, browser history, reduced-motion imagery and retry behavior; give the microsite a reproducible build and regression gate; patch the vulnerable toolchain; prepare accessibility, metadata and cache improvements. Preserve all album/frame IDs, order, share URLs, opening timings and the separate authenticated archive. No feature retirement, media upload, production write, branch-security change or main-branch merge is authorized by this local QA task.

## Build and preview

Use the registered workspace and Node/npm pins. `npm ci` installs the lockfile.

- `npm run build:microsite`: typechecks the public entry points, validates exact input hashes, emits content-hashed scripts/styles/data and a source/artifact identity into **`dist/microsite/`**. All public inputs are in Git. `microsite/collection/source-identity.json` binds the copied published JSON, camera image and splash video to the verified baseline. Poster extraction uses frame 4.8s of that public video. Do not replace these inputs through a legacy importer.
- `python3 ops/promotion/preview.py`: existing foreground NAS guard and **`http://127.0.0.1:18084/`**. The adapter serves only files in the generated candidate manifest through public routes; the existing `/full/` archive and QA-only credentials remain separate. The allowlist refreshes on rebuild. QA remains localhost-only, noindex and no-store, with its existing CSP and no production analytics.
- `PIXOR_QA_URL=http://127.0.0.1:18084 npm run test:microsite`: focused desktop/mobile checks against the identified guarded candidate. No arbitrary external server or production URL is accepted.
- `npm run test:microsite`: builds the candidate and starts its own strict-port isolated acceptance server on 4175 for CI. This synthetic server is not a replacement permanent QA environment and does not pretend to authenticate the full archive.
- `npm run build`: builds the protected archive into **`dist-archive/`**; the standard archive preview and browser matrix use that output. It cannot erase the public candidate or the preserved protected QA archive under `dist/`.

The old `microsite/player/build.mjs` and `microsite/opening/build.mjs` commands now delegate to the one public build. Historical `ops/opening/check*.mjs` scripts describe the older fixed filenames; use the current gate, which includes the full 363-frame order/final-frame contract, rather than those historical commands.

Keep the foreground preview running for owner review at this stage. Stop its own process with Ctrl-C/SIGTERM at an authorized pause/closeout; the guard performs shutdown. Do not stop unrelated applications. Do not declare CLOSE or deployment complete merely because tests pass.

## Current behavior / acceptance contract

- A failed optional opening bootstrap no longer prevents collection initialization. Intro Skip, reduced-motion bypass and album/photo links remain supported.
- Opening and closing an album create/dispose an iframe browsing context without navigating it to `about:blank`, preserving parent Back/Forward entries and focus restoration.
- The hero uses a static poster when video is paused or unavailable. Existing motion preference and video timing remain intact.
- Index and album requests have a ten-second deadline and explicit user retry. Concurrent requests are deduplicated; failures clear retryable state. Public errors reveal no details.
- The homepage fetches a small versioned album index. The player fetches just the selected versioned album, preserving every original frame and sequence. The already-public full collection JSON remains in the payload for compatibility.
- Visible and accessible album labels agree. HTML/CSS/behavior now have separate source files; intentional differences from the full archive player remain documented in its provenance.
- Canonical/Open Graph tags, robots and sitemap resources are prepared. Scripts/styles/data use hashed filenames; player HTML receives a versioned URL. Public routes and production headers must be integrated through the reviewed deployment package, not copied as an unreviewed broad location rule.
- CI runs the public-site gate on PRs and main/fix/feature pushes alongside the archive tests. This is workflow configuration, not administrative GitHub enforcement. Branch protection and main reconciliation remain separate approval/acceptance items.

## Validation and handoff

The browser gate uses synthetic replacement media for isolated interaction checks. It cannot certify all remote photographs, metadata privacy, physical Safari, image geometry or media recovery. Owner visual/editorial acceptance is required before production promotion.

Compact preflight, install, build, test and candidate evidence is retained in ignored `ops/promotion/.local/repair-2026-12-15/`. Source, dirty state, lockfile, inputs, runtime and artifact hashes are in `dist/microsite/build-identity.json`. This QA identity explicitly represents a development candidate until the source is committed and reverified.

Final local verification: clean `npm ci` with Node 24.12.0/npm 11.6.2 reports zero known vulnerabilities. Vite 7.3.8 retains the explicit Vite 6 browser compilation targets; Vitest 5.1.2, sharp 0.35.6, esbuild 0.28.2 and patched transitive dependencies are locked. The 181 unit tests plus four contract tests pass. Strict app/microsite typechecks and both builds pass. The existing default archive gate passes **29/29** with autoplay off/seamless segments on; the public desktop/mobile gate passes **24/24**, including exact opening frame order, failure/deadline recovery and Forward restoration. All final suites have zero failures/skips. The four optional archive configurations remain configured in CI; they were not all rerun locally.

An initial overlapping test run exposed a shared report-directory collision; the public gate now uses its own ignored output. A subsequent test caught an intro startup race, which was corrected with a one-second maximum bootstrap wait before falling back to the homepage. Final results above supersede those intermediate runs. The local Lighthouse snapshot reports accessibility/best-practices/SEO 100/100/100 and no label-content-name mismatch; optional agentic-browsing suggestions remain outside scope. This snapshot is not a production SEO or physical-device certification. A separate real-media check decoded and played the Backstage album without console errors. The 390px reduced-motion hero was visually inspected.

The generated index is 8,065 bytes rather than the 1,390,269-byte complete collection JSON. Full collection bytes and every original public preview file checked at preflight remain unchanged. The source publication data has not been reordered or republished. Owner visual acceptance, any deployment, GitHub hosted checks/administrative activation and CLOSE remain pending.

Production must retain the exact current release for rollback, preserve existing public legacy routes for cached pages, add only the candidate manifest's exact public routes, and keep the protected archive/authentication untouched. New routing/security headers and GitHub administrative controls need their applicable approval. Re-run the shared deployment identity gate and current production checks at that future authorized step.

`node scripts/prepare-microsite-review.mjs` verifies the current artifacts and writes the exact proposed public route blocks plus release/rollback review metadata under the existing ignored evidence directory. It neither installs configuration nor deploys. The proposed CSP retains the existing Cloudflare beacon allowance; QA continues to exclude analytics. Review/test the full merged Nginx configuration before any authorized activation. `ops/promotion/github-ruleset.proposed.json` is a concrete main-branch check policy for separate approval; it is not installed. Its check names match this branch's workflow, whose first hosted run must be verified before activation.
