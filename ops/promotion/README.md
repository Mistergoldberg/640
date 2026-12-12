# PIXOR-PROMOTE-01

Candidate only; production cutover is blocked pending Cloudflare media-host protection and applicable recovery/deployment evidence.

- Source: approved PIXAPP prototype `6e96b72`; `microsite/` preserves its design/player.
- Protected dependency: deployed PIXOR `ec04b3e9566d94636aa638a68d5f073da01fc639`; leave `/var/www/pixilation.org/current` and its media in place.
- Package: `python3 ops/promotion/package.py --prototype /absolute/path/to/pixilation-app/prototype`. Uses the existing manifest and dependency installation. Output and collection data stay ignored in `.local/`.
- Preview: `python3 ops/promotion/preview.py` uses the existing permanent port and NAS guard. The staged `dist/` contains the deployed entry/bundles, public payload and existing local catalogue. Local-only authentication is in `.local/qa-auth.json`.
- Public files: only `public-files.json`; images reuse their manifest-listed TSA production URLs. No photo-library transfer.
- Nginx candidate: `nginx.conf`, preserving DNS/TLS/password file. Public root/player; protected `/full/` plus legacy assets/data/media. Protected responses prohibit caching.
- Cutover after consolidated owner authorization: selectively upload the ten payload files to a new immutable microsite release; point `microsite-current` at it; install the reviewed Nginx config and necessary reviewed Cloudflare changes; validate then reload. Do not change the existing application pointer.
- Rollback: restore the saved `.local/nginx-before.conf`, prior microsite pointer (or remove the newly created pointer), and recorded Cloudflare rules; validate/reload. Retain the old application and all media. Edge changes are not yet specified or authorized.
- Retirement: keep PIXAPP prototype until production verification and independent recovery coverage are confirmed.

Focused checks passed: 24 albums present; representative desktop playback, mobile album/photo deep link, deployed app at `/full/`, local anonymous 401 for protected routes/assets/data, and Nginx syntax (existing QA binary; TLS directives omitted only for local syntax validation). Production media-host check failed the requested protection boundary: anonymous HTTP 200, `public, max-age=31536000, immutable`. No production changes or new recovery exercise performed.
