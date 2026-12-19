# Security Policy

## Security Posture

**Spectral Engine** is a client-side 3D optical simulation built with Next.js 15:

- Requires **zero API keys, secrets, database connections, or user accounts**.
- Performs **zero external runtime fetches** for assets, scripts, or audio.
- Validates, allowlists, and clamps all shareable URL query parameters in `src/utils/shareState.ts`.
- Strips `X-Powered-By` and sends baseline security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`) via both `next.config.ts` and `vercel.json`.

## Reporting a Vulnerability

If you discover a security vulnerability (for example, XSS, unsafe URL handling, or a vulnerable dependency), please do **not** open a public issue. Report it privately through GitHub's **Private Vulnerability Reporting** on `devtechedge/spectral-engine` or email `devtechedge@gmail.com` with:

- A clear description of the issue and affected file/route.
- Reproduction steps or a minimal proof of concept.
- Expected vs. actual behavior.

You can expect an acknowledgement promptly and a fix or mitigation plan once reproduced.
