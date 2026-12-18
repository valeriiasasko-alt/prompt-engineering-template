# SmartChef Development Instructions

These rules apply to all changes in this repository.

## Architecture
- The application uses **FastAPI** for the backend and **React + TypeScript + Vite** for the frontend.
- Read `.agents/rules/backend.md` for Python/FastAPI changes and `.agents/rules/frontend.md` for React/Vite changes.
- Keep backend responsibilities layered: routers handle HTTP and dependency injection; services contain business logic; repositories own JSON persistence; Pydantic models define request, response, and storage schemas.
- Organize frontend code by feature under `frontend/src/features/`. Use shared UI primitives from `frontend/src/components/ui/`.

## Code Standards
- Use strict typing in Python: annotate function parameters and return types, use Pydantic v2 models at API boundaries, and avoid untyped or `Any` values unless necessary and documented.
- Use FastAPI `Depends` for service and repository dependencies so components remain replaceable in tests.
- Use **RTK Query** for frontend server state and API requests, including cache tags/invalidation. Keep local interface state in Redux slices or component state as appropriate.
- Use `StubLLMClient` when no `LLM_PROVIDER` is configured. Gemini is available through the official `google-genai` SDK when explicitly selected with `LLM_PROVIDER=gemini` and configured with `GEMINI_API_KEY`. Tests and offline development must not require an external service or API key.
- Keep all user-facing interface text and generated stub recipes in Ukrainian. Preserve the strict 2–3 recipe response and dietary constraints.

## Verification Before Commit or PR
- Run the backend test suite before every commit or PR:
  ```powershell
  cd backend
  uv run --no-sync python -m pytest -q
  uv run --no-sync python -m mypy app
  uv run --no-sync ruff check app test_endpoints.py
  ```
- Run frontend tests and verification for frontend changes:
  ```powershell
  cd frontend
  npm test
  npm run build
  npm run lint
  ```
- Do not commit or submit a PR with failing required checks. Report any unavailable check and its reason instead of claiming it passed.
