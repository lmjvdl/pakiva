---
name: testing-docs
description: Testing and documentation requirements.
---
# Testing & docs
- Each backend app has `tests/` (models, services, selectors, API). Each frontend feature has component/hook/schema tests. Run before closing a phase.
- Persian docs (written at the end, updated per phase): `docs/backend.md`, `docs/frontend.md`, `docs/admin-guide.md`, `docs/deployment.md`. Docs are Persian; code comments are English.
- Before finishing a phase: run lint, typecheck, tests, and production builds; update `docs/PHASES.md`.
