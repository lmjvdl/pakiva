---
name: security
description: Security hardening rules for backend and frontend.
---
# Security rules
- Backend: DEBUG off in prod, SECURE_* settings, HSTS, secure/httponly/samesite cookies, CSRF, CORS allowlist, django-axes or throttling on login/OTP, DRF throttles, password validators, JWT short-lived + refresh rotation, input validation in serializers, parameterized ORM only, file upload validation (type/size), admin API superuser-only, audit log.
- Frontend: security headers in next.config (CSP with nonces, X-Content-Type-Options, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy, COOP), no secrets in NEXT_PUBLIC_*, sanitize any rendered user content.
- JSX article rendering is an XSS risk: compile server-side in a sandbox, whitelist components, no arbitrary imports/network/eval.
- nginx: TLS, rate limits, hidden server tokens, gzip/brotli, static caching.
