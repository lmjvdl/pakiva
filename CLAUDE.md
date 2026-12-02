# HomePlus (هوم‌پلاس) — Project Rules

Persian-only, RTL, mobile-first e-commerce for home appliances only (Digikala-like). No digital, mobile or laptop products anywhere in copy, SEO or seed data.
Monorepo: `backend/` (Django), `frontend/` (Next.js), `infra/` (nginx, postgres, redis, compose), `docs/`.
Phases and status live in `docs/PHASES.md`. Always work phase by phase and update it.
Detailed rules live in `.claude/skills/*/SKILL.md` — read the relevant one before coding.

## Global rules (never violate)
1. Code, comments, docstrings, commit messages: English only. UI text: Persian only. No Persian comments.
2. Currency is Rial (IRR). Store integers (BigInteger), format on the client. Jalali dates in the UI, UTC in the DB.
3. No hard-coded color values anywhere in code. Colors come only from Tailwind theme tokens (see ui-ux-theme).
4. Frontend: TypeScript strict, ZERO `any`, no `@ts-ignore`. Validation with zod, forms with react-hook-form.
5. User-facing messages (toasts, errors, success) come from the backend response (`message` field). The frontend never invents message text.
6. Config in env: backend `.env`, frontend `.env` (typed + validated at startup). Never commit secrets.
7. Purchase price (cost/invoice) is admin-only; it must never appear in any public serializer/response.
8. Small, reusable, single-purpose components/functions. Follow clean code; no dead code.
9. Every feature ships with tests (backend pytest, frontend vitest + testing-library; e2e with playwright for key flows).
10. Both projects must build with zero errors/warnings-as-errors before a phase is closed.
11. Security headers and hardening on both sides (see security skill).
12. Backend apps contain only sub-folders that have real content (no empty placeholder packages). Frontend: no image files inside `src/app` (images/icons live in `public/`).
13. Mobile-first, responsive at every size; light + dark themes; minimal look; GPU-friendly CSS transitions only (transform/opacity), respect prefers-reduced-motion.
