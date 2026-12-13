# PIXOR-PROMOTE-01

Historical microsite promotion record. Current opening release and rollback: [PIXOR-02](../opening/README.md).

Production release: `microsite-cb2b01f` at https://pixilation.org/; existing application at https://pixilation.org/full/. The accepted ten-file microsite payload is unchanged from `cb2b01f` (2,654,572 bytes). Production smoke testing identified and corrected Nginx index handling for the two directory URLs `/` and `/full/`.

- Existing application: `ec04b3e9566d94636aa638a68d5f073da01fc639`, release `9287a76d7d48b5f4571d06923d48bd59eb919a2fe9da7b1c019fad19b5a162fe`. Its `current` pointer, data and media remain in place.
- Public files: exactly `public-files.json`, served through `/var/www/pixilation.org/microsite-current`. Collection images reuse their existing TSA URLs. No photo transfer or R2 change.
- Authentication: existing password file protects `/full/`, legacy application assets/data/media, and non-public routes. Protected responses use `private, no-store`. Existing public R2 access is explicitly accepted.
- Cloudflare: authenticated read confirmed no Cache Rules or Origin Rules entrypoint and an empty Page Rules list. No changes to Cloudflare, DNS or TLS.
- Procedure: existing immutable-file staging and atomic-pointer promotion. `nginx.conf` is the installed configuration. Private deployment, payload, edge and recovery receipts are in ignored `.local/` and the encrypted release checkpoint.
- Recovery: the previous application and four configuration/auth/TLS files were independently recovered from B2 snapshot `bb3cbfb8aed33802d6082062c60a1adba3aa3d01300ae77ffd8cad54079810a6`. The deployed release/configuration and prototype source/assets were independently restored from B2 snapshot `9469888997a1607c686dd05a7b6ad83b2470b024fe251244ed24bfe3720610eb` before prototype retirement. Media recovery remains separate accepted debt in `infrastructure-debt.json`.
- Rollback: restore `/var/www/pixilation.org/releases/microsite-cb2b01f-rollback/nginx-before.conf` to `/etc/nginx/sites-available/pixilation.org`; validate with `nginx -t`, reload Nginx, confirm the original root password challenge, then remove only the newly created `microsite-current` pointer. Keep the existing application, media and immutable release files. The rollback was exercised automatically during failed origin readiness checks.
- Verification: public entry and representative album playback pass through Cloudflare; `/full/`, legacy and nested data/assets/media/API paths return 401 with no-store; www redirects correctly. The owner confirmed the signed-in archive and album work at `/full/`.
- Local QA: `python3 ops/promotion/preview.py` uses permanent port 18084 and the existing NAS guard. Runtime data and local-only credentials remain ignored. The accepted QA implementation is unchanged.
- Repackaging: `package.py --prototype PATH` is the original manifest-based assembly helper. After prototype retirement, restore its exact source/assets from the encrypted checkpoint when needed; do not repeat collection extraction. The redundant `.local/payload/` staging copy was verified against the recovered release and retired during PIXOR-02 hygiene.

PIXAPP prototype retirement is committed as `28c00f3` on `dev/pixapp-prototype-03`; its original application and unrelated work are preserved. Its temporary local Nginx location and staged prototype files were removed after independent recovery verification.
