# OSAMA STORE — private owner file API

This Worker pairs with `../admin.html`. It stores uploaded objects in Cloudflare R2 and requires a bearer token for listing, uploading and deleting. Download links are served as attachments (`application/octet-stream` + `nosniff`) so uploaded HTML/SVG/script files are not executed as a site origin.

## One-time owner setup

1. In Cloudflare R2, create a bucket named `osama-store-files` (or change `bucket_name` in `wrangler.toml`). Confirm the account dashboard shows the bucket as created before continuing.
2. Install Wrangler locally and authenticate your own Cloudflare account. No credentials belong in this repository.
3. From this folder, run `npx wrangler secret put ADMIN_TOKEN` and paste a long random secret (at least 32 characters). Keep it private; do not commit it or share it.
4. Edit `ALLOWED_ORIGIN` in `wrangler.toml` to the exact published Pages origin, without a trailing slash.
5. From this `cloudflare-worker` folder, run `npx wrangler deploy`. Keep the terminal output and copy the deployed `https://...workers.dev` URL for the owner dashboard.
6. Open `/admin.html`, enter the deployed Worker URL and the same owner token.

## Limits and safety

- The Worker fails closed if `ADMIN_TOKEN` is missing or shorter than 32 characters.
- Upload/list/delete require the owner token. CORS is restricted to `ALLOWED_ORIGIN`.
- Maximum file size defaults to 100 MiB and can be adjusted with `MAX_FILE_SIZE_MB`. The Worker passes the uploaded file stream to R2 rather than creating a second full in-memory copy.
- Files of any format can be stored, but download responses are forced to attachment/octet-stream with `X-Content-Type-Options: nosniff`.
- The dashboard keeps the token in page memory only. It is not written to localStorage or repository files; closing/reloading the page clears it.
- The returned download URL is public to anyone who receives it. Do not upload private or sensitive documents. Expiring signed links would be required for private downloads.
- This is an owner-managed upload interface, not a malware scanner. Only upload files you own and trust.

## API

- `GET /api/files` — owner token required; returns up to 1,000 objects.
- `POST /api/upload` — owner token required; multipart form field `file`.
- `DELETE /api/files/{encoded-key}` — owner token required.
- `GET /api/download/{encoded-key}` — serves an attachment. The link is public once shared.


## Safe first test

After deployment, open `admin.html` from the published Pages site, enter the exact Worker URL and owner token, and connect. Upload a small harmless test file (for example a plain `.txt` file), confirm it appears in the list, download it, and compare its contents. Then delete the test file from the dashboard. Do not test with private documents or executable files.

If connection fails, check that `ALLOWED_ORIGIN` exactly matches the published site origin (scheme and hostname, no trailing slash), that the `ADMIN_TOKEN` secret is configured, and that the R2 bucket binding name is `FILES_BUCKET`. Never paste the owner token into chat, GitHub, screenshots, or source files.
