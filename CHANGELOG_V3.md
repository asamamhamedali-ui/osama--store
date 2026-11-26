# OSAMA STORE V3 — Change log

## Owner file center
- Added `admin.html`, a dedicated owner dashboard for multi-file uploads, file search, listing, copy-link, download and delete.
- Added `cloudflare-worker/` with authenticated upload/list/delete endpoints backed by an R2 bucket.
- Upload accepts arbitrary file types, with a configurable 100 MiB default per-file cap.
- Management endpoints require a long owner secret stored as a Cloudflare Worker Secret. The dashboard holds it in memory only.
- Download responses are forced to attachment/octet-stream with `X-Content-Type-Options: nosniff`.

## Visual refresh
- Added a more layered hero background, subtle grid texture, refined cards and hover states.
- Added a dark/light appearance switch saved locally on the visitor's device.
- Improved the home hero highlights and updated the site notice.

## Important deployment notes
- The static Pages site alone cannot persist uploaded files. The Worker and R2 bucket must be configured by the owner using the instructions in `cloudflare-worker/README.md`.
- Uploaded file links are public to anyone who has the link. Do not upload private documents.
- No Cloudflare account settings, secrets, buckets or deployments were changed by this package build.
