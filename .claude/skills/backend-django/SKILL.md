---
name: backend-django
description: Backend structure and conventions for the Django project. Use for any work under backend/.
---
# Backend rules
- Latest Django + DRF, Python latest stable, PostgreSQL, Redis, Celery (+beat). Settings in `config/settings/{base,dev,stage,prod}.py`, read env via django-environ; `.env.example` lists every variable.
- Layout: `apps/<app>/{apps.py, managers/, migrations/, models/, permissions.py, selectors/, serializers/, services/, signals/, urls.py, validators/, views/, commands (management/), tests/}`. Folders hold one module per concern, with `__init__.py`. **Create a folder only when it has real content** (no empty placeholder `signals/`, `managers/`, `validators/`, `tests/`, ... in apps that do not need them); add it the moment the first module is written.
- Apps: accounts, common, permissions, rbac, utils (date_converter, helper_functions), plus catalog, brands, cart, orders, payments, shipping, sms, tickets, articles, reports, marketplace, settings (site config), banners.
- Layering: views thin -> services (writes, business logic) -> selectors (reads/queries) -> models. No business logic in views/serializers.
- Every API response uses one envelope: `{success, message, data, errors}`; `message` is Persian and is what the frontend toasts.
- Money: BigIntegerField in Toman. `cost_price` never in public serializers (separate admin serializers).
- Admin API under `/api/admin/` requires superuser (IsSuperUser permission) and `/admin/login` is superuser-only.
- Comments/docstrings English only. Type hints everywhere. Tests: pytest + pytest-django + factory_boy per app.
- Dockerfile, Dockerfile.stage, Dockerfile.prod, entrypoint.sh (migrate, collectstatic, gunicorn/uvicorn).
