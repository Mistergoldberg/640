# Public microsite / local QA

## Landing intro development cycle — December 18, 2026

Canonical authority: [/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md](/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md), the registered PIXOR workspace and `AGENTS.md`. The owner requested a new local development cycle and subsequently revised the exit destination: **Skip intro returns to the landing animation**. Scope is the public landing intro and focused regression checks; production promotion is not authorized.

Starting branch `fix/microsite-local-qa`, clean HEAD `11e2a85c37576861622392a9c79eea683b27ad77`, was fetched without merging or resetting; no stashes existed. Work continues on `feature/landing-player-intro`, preserving the prior accepted, undeployed repairs. The required preflight receipt is `/Users/jaredgoldberg/Development/nas-qa/tsa-runtime/evidence/workflow-preflight-pixor-20261219T033921930388Z.json`. Its archive probe remains distinct from the public microsite: a separate read-only SSH check confirmed `/var/www/pixilation.org/releases/microsite-baa5df7`, index SHA-256 `39996b0705ee5a3706fe2f3c530a008f8f264177dc2280d99af50b168c733298`, and collection SHA-256 `1b3ae54aa012f18d250d43edaab70559d445da0ecda3a08d678171ea18234235`. No content refresh is needed.

Acceptance and behavior:

- One existing splash animation cycle, then the real Backstage player in an isolated iframe using the same player bundle, CSS and exact instruction icons as album playback.
- The existing next/previous demonstration runs once (four 700ms cues), followed by the speed-control cue (1,100ms), on desktop and mobile. The photographs are from Backstage. Instructions start only after the first image is ready, then playback starts at the existing 100ms pace with full controls.
- The tour runs once per landing intro. Replay does not repeat it; Help remains available on demand. Ordinary album/deep-link entry remains unchanged.
- Skip intro remains available during instructions and playback at the bottom-right, with the original diagonal arrow and Raleway typography. On narrow screens the player controls sit above it to keep both usable. It disposes the player and returns to `#splash`, with keyboard focus on the animation heading. Escape also exits. At the album's final frame the player stays available with Replay; the prior automatic exit after frame 363 is intentionally replaced.
- Reduced-motion visits, deep links and history restoration retain their bypass. A changed motion preference disposes the intro. Existing startup deadlines release the homepage if the module, album or first image cannot become ready.
- All 363 Backstage frames and publication inputs remain unchanged. The prior generated sequence JSON remains published for compatibility, while the intro now loads the same bounded album manifest as the normal player. No archive source, media or publication authority is changed.

Use the existing build, guarded preview and focused gate below. Installation uses the committed lockfile with Node 24.12.0/npm 11.6.2. Browser checks substitute known media and do not establish physical Safari or remote-library availability. Visual owner acceptance remains pending.

December 18 validation: clean `npm ci --no-audit --no-fund` completed with Node 24.12.0/npm 11.6.2; `npm test` passed 181 unit tests and four contract tests. Both `npm run build:microsite` (strict unused-local/parameter checks included) and `npm run build` passed. The isolated public gate passed 32/32; after correcting landscape Help spacing, `PIXOR_QA_URL=http://127.0.0.1:18084 npm run test:microsite` passed **32/32, zero failures/skips**, including full Backstage order, replay, control handoff, landscape control separation, keyboard exit, reduced motion, failure recovery and existing album history. Build flags remain homepage autoplay off / seamless year segments on; the landing tour is a separate microsite behavior. The archive browser matrix was not rerun because protected archive source is unchanged.

Real-photo Chrome inspection at 1440×900, 390×844 and 844×390 confirmed decoded 640×480 images, visible instructions/controls, usable exit and no page errors. This is browser emulation, not physical Safari acceptance. Baseline, screenshots, build identities and validation receipt are retained in ignored `ops/promotion/.local/intro-2026-12-18/`. The initial sandbox attempt could not bind the test port; the authorized localhost rerun passed. Guarded QA remains running for owner review. Production remains undeployed.

The owner's subsequent Skip revision restores the original diagonal SVG arrow (`M5 19 19 5M5 5h14v14`), typography and bottom-right placement, and changes the destination from the collection to the playing landing animation. The strict microsite build and eight focused desktop/mobile cases passed with zero failures/skips. Checks cover button geometry, keyboard exit, animation playback, instruction spacing and landscape controls. Real-photo Chrome screenshots at the three sizes above show no overlap or page errors. Prior full-suite results describe the earlier candidate; this contained revision used the focused gate. Evidence uses the `skip-revision-` prefix in the same local evidence directory.

A follow-up heading-focus fix suppresses only the native outline on `#title[tabindex="-1"]`, preserving the Skip reading-focus handoff and all interactive focus indicators. The strict build and two desktop/mobile Skip cases passed (zero failures/skips). Chrome mouse checks for both splash and player exits confirmed the heading stays focused with no outline, and Tab advances to the story link with its visible 2px outline. Native Safari was not run; local WebKit is unavailable. Evidence uses the `focus-fix` prefix.

## December 15 baseline and scope

Authority: `/Volumes/Development-QA/DEVELOPMENT-OPERATING-FRAMEWORK.md`, the sole workspace registry and `AGENTS.md`. Owner requested correction of the December 14 audit through local QA. The owner subsequently confirmed acceptance and requested development closeout on December 15, 2026. This authorizes preserving the accepted branch and recovery evidence and stopping local QA; production deployment and administrative GitHub changes remain separate.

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

Run the foreground preview during owner review. Stop its own process with Ctrl-C/SIGTERM at an authorized pause/closeout; the guard performs shutdown. Do not stop unrelated applications. Do not declare CLOSE or deployment complete merely because tests pass.

## December 15 repair behavior / acceptance contract

- A failed optional opening bootstrap no longer prevents collection initialization. Intro Skip, reduced-motion bypass and album/photo links remain supported.
- Opening and closing an album create/dispose an iframe browsing context without navigating it to `about:blank`, preserving parent Back/Forward entries and focus restoration.
- The hero uses a static poster when video is paused or unavailable. Existing motion preference and video timing remain intact.
- Index and album requests have a ten-second deadline and explicit user retry. Concurrent requests are deduplicated; failures clear retryable state. Public errors reveal no details.
- The homepage fetches a small versioned album index. The player fetches just the selected versioned album, preserving every original frame and sequence. The already-public full collection JSON remains in the payload for compatibility.
- Visible and accessible album labels agree. HTML/CSS/behavior now have separate source files; intentional differences from the full archive player remain documented in its provenance.
- Canonical/Open Graph tags, robots and sitemap resources are prepared. Scripts/styles/data use hashed filenames; player HTML receives a versioned URL. Public routes and production headers must be integrated through the reviewed deployment package, not copied as an unreviewed broad location rule.
- CI runs the public-site gate on PRs and main/fix/feature pushes alongside the archive tests. This is workflow configuration, not administrative GitHub enforcement. Branch protection and main reconciliation remain separate approval/acceptance items.

## December 15 validation and handoff

The browser gate uses synthetic replacement media for isolated interaction checks. It cannot certify all remote photographs, metadata privacy, physical Safari, image geometry or media recovery. Owner visual/editorial acceptance is required before production promotion.

Compact preflight, install, build, test and candidate evidence is retained in ignored `ops/promotion/.local/repair-2026-12-15/`. Source, dirty state, lockfile, inputs, runtime and artifact hashes are in `dist/microsite/build-identity.json`. This QA identity explicitly represents a development candidate until the source is committed and reverified.

Final local verification: clean `npm ci` with Node 24.12.0/npm 11.6.2 reports zero known vulnerabilities. Vite 7.3.8 retains the explicit Vite 6 browser compilation targets; Vitest 5.1.2, sharp 0.35.6, esbuild 0.28.2 and patched transitive dependencies are locked. The 181 unit tests plus four contract tests pass. Strict app/microsite typechecks and both builds pass. The existing default archive gate passes **29/29** with autoplay off/seamless segments on; the public desktop/mobile gate passes **24/24**, including exact opening frame order, failure/deadline recovery and Forward restoration. All final suites have zero failures/skips. The four optional archive configurations remain configured in CI; they were not all rerun locally.

An initial overlapping test run exposed a shared report-directory collision; the public gate now uses its own ignored output. A subsequent test caught an intro startup race, which was corrected with a one-second maximum bootstrap wait before falling back to the homepage. Final results above supersede those intermediate runs. The local Lighthouse snapshot reports accessibility/best-practices/SEO 100/100/100 and no label-content-name mismatch; optional agentic-browsing suggestions remain outside scope. This snapshot is not a production SEO or physical-device certification. A separate real-media check decoded and played the Backstage album without console errors. The 390px reduced-motion hero was visually inspected.

The generated index is 8,065 bytes rather than the 1,390,269-byte complete collection JSON. Full collection bytes and every original public preview file checked at preflight remain unchanged. The source publication data has not been reordered or republished. Owner acceptance was confirmed December 15, 2026; deployment and GitHub administrative activation remain pending.

## Accepted development closeout

The owner accepted candidate `864c78ecf66ac05074a29d3e0b4deb6a6ded3521` with “confirmed. close out dev work”. Its artifact tree is `6bcf4615f50bdf07f89ec7b134bc22256973896708aeb7ec35d979ec41d1ef00` and source tree is `30ed1f23ef01de5f71287af33b1d355c01d28323afe3cf89b2ff6f377c626c0f`. Closeout documentation does not change application behavior. The branch `fix/microsite-local-qa` is intentionally undeployed; `main`, the protected archive and the other worktrees remain preserved. Production was freshly checked and still resolves to `microsite-baa5df7` with index SHA-256 `39996b0705ee5a3706fe2f3c530a008f8f264177dc2280d99af50b168c733298`.

The final operational receipt is `ops/promotion/.local/repair-2026-12-15/closeout.json`. It records actual Git publication, existing encrypted development recovery, artifact preservation and guarded preview shutdown. The permanent runtime and current candidate remain available for reuse. PIXOR has no local database export requirement. Existing original-media recovery debt and the pending broader recovery schedule are unchanged. Production promotion requires its exact candidate/rollback review and separate authorization.

Production must retain the exact current release for rollback, preserve existing public legacy routes for cached pages, add only the candidate manifest's exact public routes, and keep the protected archive/authentication untouched. New routing/security headers and GitHub administrative controls need their applicable approval. Re-run the shared deployment identity gate and current production checks at that future authorized step.

`node scripts/prepare-microsite-review.mjs` verifies the current artifacts and writes the exact proposed public route blocks plus release/rollback review metadata under the existing ignored evidence directory. It neither installs configuration nor deploys. The proposed CSP retains the existing Cloudflare beacon allowance; QA continues to exclude analytics. Review/test the full merged Nginx configuration before any authorized activation. `ops/promotion/github-ruleset.proposed.json` is a concrete main-branch check policy for separate approval; it is not installed. Its check names match this branch's workflow, whose first hosted run must be verified before activation.
