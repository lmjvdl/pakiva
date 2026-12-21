# HomePlus (هوم‌پلاس) — Project Rules

Persian-only, RTL, mobile-first e-commerce for home appliances only (Digikala-like). No digital, mobile or laptop products anywhere in copy, SEO or seed data.
Monorepo: `backend/` (Django), `frontend/` (Next.js), `infra/` (nginx, postgres, redis, compose), `docs/`.
Phases and status live in `docs/PHASES.md`. Always work phase by phase and update it.
Detailed rules live in `.claude/skills/*/SKILL.md` — read the relevant one before coding.

## Global rules (never violate)
1. Code, comments, docstrings, commit messages: English only. UI text: Persian only. No Persian comments.
2. Currency is Toman (the stored and displayed unit everywhere). Store integers (BigInteger), format on the client. External APIs that need Rial (Zibal, Postex, structured data) are converted only at that boundary (`apps.common.money`, `tomanToRial`). Jalali dates in the UI, UTC in the DB.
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

## Deploy workflow (trigger word: "deploy" / "دیپلوی")
If the user's message contains the word "deploy" (or "دیپلوی"), the task is not finished when the code works. Right after finishing the task, without asking again:
1. Run the relevant checks (tests, lint, typecheck, build) and fix failures first.
2. Work on a branch created from an up-to-date `main` and named after the task (never reuse an old, already merged branch). Commit only the files that belong to this task.
3. Push, open a pull request, wait for CI to pass, then merge it (merge commit). Never merge while CI is red or pending.
4. Watch the CI/CD run on `main` until the `Deploy to production` job finishes, and verify that it actually succeeded. Do not stop at "merged".
5. If CI, the build or the deploy fails, find the cause, fix it on a new branch, and repeat steps 3-4 until the deploy really succeeds on the server. Report the final deploy status, and say plainly if something could not be verified.
Without the trigger word, push and open the pull request only when asked, and never merge or deploy on your own.
