# verisum

**Compute and verify file checksums (SHA-256, SHA-512, MD5, BLAKE3…) in your browser — nothing is uploaded.**

Live: https://verisum.benrichardson.dev

---

## what it is

You downloaded a Linux ISO, a signed installer, a database dump, or a wallet backup, and the download page lists a `SHA256SUMS` line next to it. To trust the file, its hash has to match. Every "online checksum calculator" wants you to **upload the file first** — which is backwards: the whole point of verifying is that you don't fully trust the file, and uploading a multi-gigabyte (or sensitive) blob to a stranger's server is slow, leaky, and pointless.

Verisum does the whole job locally. Drop the file, it streams the bytes through a WebAssembly hashing engine, and you paste the published checksum to get an instant ✓ MATCH / ✗ NO MATCH. It also hashes text (UTF-8, hex or base64) across every algorithm at once, and computes keyed HMACs. It's for developers, sysadmins, and anyone verifying a download who would rather not hand the file to a website.

## how it works

**Files.** A dropped `File` is read through its `ReadableStream` (`File.stream()`) in a dedicated Web Worker. Each chunk is fanned into one incremental hasher per selected algorithm, so a multi-gigabyte file is hashed with flat memory and a live throughput readout — the main thread never blocks. Finished digests appear in monospace with copy buttons and a ready-made `sha256sum`-style `<hash>  <filename>` line.

**Verify.** Paste the expected checksum — a bare digest, an uppercase digest, a `sha256:<hex>` prefix, a GNU `<hash>  file` line, or a BSD `SHA256 (file) = <hash>` line all normalise correctly. Verisum detects the algorithm by digest length, auto-enables and computes it if you hadn't already, and compares. When several algorithms share a length (SHA-256, SHA3-256, BLAKE2b-256, BLAKE3 are all 64 hex chars) it matches against whichever digest actually equals the pasted value.

**Text / HMAC.** The Text tab hashes typed input (interpreted as UTF-8, hex, or base64) across all nine algorithms live. The HMAC tab computes a keyed digest (HMAC-SHA256/512/1, HMAC-MD5, HMAC-SHA3-256) from a secret key and message.

## browser APIs used

- **hash-wasm (WebAssembly)** — streaming MD5, CRC-32, SHA-1/256/512, SHA3-256, BLAKE2b-256, BLAKE3, xxHash-64. Algorithms browsers can't do natively; the WASM is bundled inline so nothing is fetched and it works offline.
- **`File.stream()` → ReadableStream** — chunked reads so memory stays flat regardless of file size.
- **Web Workers** — hashing runs off the main thread with cooperative abort and progress streaming.
- **Web Crypto (SubtleCrypto)** — underpins the HMAC constructions.
- **Clipboard API** — copy any digest or the full checksum line; paste-to-verify.
- **Service Worker** — offline app shell (PWA) after first load.

## security / privacy model

**Protected**
- The file's bytes, and any text or keys you type, never leave your device. There is no upload endpoint anywhere in the code.
- No account, no cookies for your data, no third-party fonts, no watermark.
- Once loaded, the tool runs fully offline.

**Not protected**
- A matching checksum proves **integrity** (the file is bit-identical to what was hashed), not **authenticity**. If an attacker replaced both the file and its published checksum, they would still agree. For authenticity you need a signature (GPG, minisign) — Verisum does not check those.
- MD5, SHA-1 and CRC-32 are offered for compatibility but are broken/weak — use them only for accidental-corruption checks, never for security decisions.
- A checksum is not a secret, but your file is — Verisum can't stop you from sharing the file after you've hashed it.

**Trust model**
- The static site bundle (hash-pinned by the GitHub Pages deploy) and the TLS chain between you and GitHub Pages.
- The bundled `hash-wasm` WebAssembly module, which runs locally in a worker.
- A Cloudflare Web Analytics beacon records anonymous page views — no cookies, no fingerprinting, no cross-site tracking; your files/data are never sent to it.

## stack

- Vite 6 + vanilla TypeScript
- [hash-wasm](https://github.com/Daninet/hash-wasm) for all digests (inline WASM, streaming)
- Vitest for unit tests (67 tests, including published hash vectors and HMAC RFC test cases)
- GitHub Pages for hosting, deployed via GitHub Actions

No runtime dependencies beyond hash-wasm. No cookies, no fingerprinting, no third-party fonts. Anonymous, cookie-less page-view counts via Cloudflare Web Analytics — no personal data, no cross-site tracking.

## local development

```bash
npm install
npm run dev      # vite dev server on :5173
npm test         # run vitest suite
npm run build    # produce dist/ for deploy
npm run preview  # serve dist/ locally
```

## deploying

A push to `main` triggers `.github/workflows/deploy.yml`, which runs tests, builds, and deploys `dist/` to GitHub Pages. The custom domain is set via `public/CNAME` — point a `CNAME` DNS record for `verisum.benrichardson.dev` at `ben-gy.github.io`.

## license

[GNU Affero General Public License v3.0 or later](./LICENSE), with an attribution
requirement added under section 7(b) — see
[ADDITIONAL-TERMS.md](./ADDITIONAL-TERMS.md).

In short: you may run, modify, redistribute and even sell this, but if you
distribute it — or run a modified version where other people can reach it — you
have to publish your source under the same licence and keep the attribution. A
separate commercial licence without those obligations is available on request:
<hi@ben.gy>.

Third-party components keep their own licences — see
[THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
