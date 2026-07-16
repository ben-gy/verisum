# Verisum — Build Review

This file exists only to create a reviewable PR. All code is already deployed on `main`.

**Merge this PR to acknowledge the build.** Closing without merging is also fine.

## Links

- **GitHub Pages:** https://ben-gy.github.io/verisum/ *(redirects to custom domain once DNS is set)*
- **Custom domain:** https://verisum.benrichardson.dev *(live after DNS + cert below)*

## DNS setup required

Add in Cloudflare (`benrichardson.dev` zone):

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | `verisum` | `ben-gy.github.io` | DNS only (grey cloud) |

Then trigger cert issuance:
```bash
gh api repos/ben-gy/verisum/pages -X PUT -f cname=""
sleep 3
gh api repos/ben-gy/verisum/pages -X PUT -f cname="verisum.benrichardson.dev"
```
