# Tool Plan: Verisum

## Overview
- **Name:** Verisum
- **Repo name:** verisum
- **Tagline:** Compute and verify file checksums (SHA-256, MD5, BLAKE3…) in your browser — nothing is uploaded.

## Problem It Solves
You just downloaded a 4 GB Linux ISO, a signed installer, a database dump, or a wallet backup, and the download page lists a `SHA256SUMS` line next to it. To trust the file you have to check that its hash matches. Every "online checksum calculator" and "hash a file online" site asks you to **upload the file first** — which is absurd: the whole reason you're verifying is that you don't fully trust it, and uploading a multi-gigabyte (or sensitive) file to a stranger's server is slow, leaky, and pointless. Verisum does the whole job locally: drop the file, it streams it through a WASM hasher, and you paste the expected checksum to get an instant ✓/✗. It also hashes text/hex/base64 and computes HMACs.

## Why This Must Be Client-Side
- **Sensitive / large-file handling** — you verify the files you're wary of (ISOs, installers, backups, key material). Uploading them to a hashing site is the exact anti-pattern; local streaming hashes a 4 GB file with flat memory and no network.
- **Privacy** — a checksum reveals nothing, but the *file* does. It never leaves the tab.
- **Speed / offline** — hashing is CPU-bound and instant locally; once loaded it works on a plane (PWA). Offline is itself proof nothing is uploaded.
- **No-account friction** — no sign-up, no per-file size cap, no "upgrade to hash files over 10 MB".

## Browser APIs / Libraries Used
| API / Library | What it does for us | Fallback if unsupported |
|---------------|----------------------|-------------------------|
| hash-wasm (WASM) | Streaming MD5, CRC-32, SHA-1/256/512, SHA3-256, BLAKE2b, BLAKE3, xxHash-64 — algorithms browsers can't do natively, with incremental `update()` | N/A — core requirement (bundled, offline) |
| `File.stream()` → ReadableStream | Stream huge files chunk-by-chunk into the hasher so memory stays flat regardless of file size | `arrayBuffer()` whole-file read (small files) |
| Web Workers | Hashing runs off the main thread; UI stays responsive; progress + throughput streamed back | Main-thread fallback |
| Web Crypto (SubtleCrypto import/sign) | HMAC signing for the HMAC tab | Shown only where available |
| Clipboard API | Copy any hash; paste expected checksum / text to verify | Manual select/copy |
| Drag & Drop / File API | Drop one or many files | Tap-to-pick input |
| Service Worker (PWA) | Offline after first load | Works online-only |

## Workflow (input → process → output)
1. **Files tab (primary):** drop one or more files (or tap to pick). Choose algorithms (SHA-256 on by default). Each file streams through the selected hashers in a worker with a determinate progress bar and MB/s readout; results land in a per-file, per-algorithm table with copy buttons.
2. **Verify:** paste an *expected* checksum (from a `SHA256SUMS` line, a release page, etc.). Verisum auto-detects the algorithm by length, auto-enables it if needed, and shows a bold ✓ MATCH / ✗ NO MATCH against the computed hash — naming which algorithm matched.
3. **Text tab:** type/paste text (or switch input to hex/base64) and see live hashes across every algorithm.
4. **HMAC tab:** enter a secret key + message, pick an algorithm, get the keyed HMAC.

## Non-Goals
- No signature verification (GPG/PGP, minisign) — that's a different trust model; this is checksum matching only. (Logged for a possible sibling tool.)
- No "crack this hash" / rainbow-table lookup.
- No cloud sync, no history persistence of file contents.
- v1 hashes files sequentially (one worker); no parallel multi-core pool.

## Target Audience
A developer, sysadmin, or security-conscious downloader at their desk who just pulled down an ISO/installer/backup and wants to confirm it matches the published checksum — without uploading a multi-gig file to a random website. Comfortable with the word "SHA-256", wants a fast, no-nonsense, dark, monospace-forward tool.

## Style Direction
**Tone:** technical, precise, trustworthy — commit to it.
**Colour palette:** near-black background, cool cyan-teal accent (reads as "integrity / verified"), decisive green/red for match/mismatch. Monospace for every hash value.
**UI density:** compact — this is a dev tool; show a lot without clutter.
**Dark/light theme:** dark (technical/security audience).
**Reference tools for feel:** CyberChef, the JWT.io debugger, a terminal `sha256sum` session.

## Technical Architecture
- **Stack:** Vanilla TypeScript + Vite (no React — single workspace, tab switching is trivial state).
- **Key libraries:** `hash-wasm` (all digests, streaming; bundles its own WASM inline so it works offline with no separate asset).
- **Worker strategy:** single dedicated worker that streams a file via `File.stream()`, feeds N incremental hashers, and posts `{processed,total,throughput}` progress + a final `{hashes}` map. Files processed sequentially.
- **Storage:** localStorage for UI prefs only (selected algorithms, active tab, text input mode). Never file contents.

## Privacy & Trust Model
**Protected**
- The file's bytes, the text/keys you type, and every computed hash stay in the tab. There is no upload endpoint anywhere in the code.
- No account, no cookies for your data, no third-party fonts, only an anonymous page-view count.
- Once loaded, the tool runs fully offline.

**Not protected**
- A checksum is not a secret, but the file is — Verisum can't stop you from sharing a file after you've hashed it.
- A matching checksum proves *integrity* (the file is bit-identical to what the publisher hashed), not *authenticity* — if the download page and its checksum were both tampered with, they'd still agree. For authenticity you need a signature (GPG/minisign), which this tool does not check.
- MD5, SHA-1 and CRC-32 are offered for compatibility but are cryptographically broken/weak — fine for accidental-corruption checks, not for security decisions.

**Trust surface**
- The static site bundle (hash-pinned by the GitHub Pages deploy) and the TLS chain between you and GitHub Pages.
- The bundled `hash-wasm` WebAssembly module, which runs locally in a worker.
- A Cloudflare Web Analytics beacon records anonymous page views — no cookies, no fingerprinting, no cross-site tracking; your files/data are never sent to it.

## UX Required Surfaces
- Drop zone / multi-file input (drag-drop, tap-to-pick, paste-to-verify).
- Determinate per-file progress with MB/s throughput.
- Verify field with auto-detect + bold ✓/✗ result.
- Event log drawer (Dropwell pattern) with in-drawer `×` + Escape.
- How-It-Works modal (streaming-hash steps).
- Privacy (threat model) modal — header button labelled "Privacy".
- About modal with benrichardson.dev + sites.benrichardson.dev attribution.
- Output: copy each hash; copy a full `sha256sum`-style line; Web Share where available.
- Keyboard: Escape closes modals/drawer, Cmd/Ctrl+V pastes to verify/text.
- Sticky footer with the directory backlink.
