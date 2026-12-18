---
applyTo:
  - "backend/**"
---

# SmartChef Backend Rules

These rules apply to all code under `backend/`.

## Stack and architecture
- Use FastAPI and Pydantic v2 with layered responsibilities: routers handle HTTP/DI, services own business rules, repositories own JSON persistence, and models define API/storage schemas.
- Use `Depends` for replaceable service, repository, and LLM dependencies.
- Add parameter and return annotations to functions. Keep models and public interfaces strictly typed; avoid `Any` unless necessary and documented.

## Recipe generation
- `StubLLMClient` is the fallback when `LLM_PROVIDER` is unset. `LLM_PROVIDER=gemini` selects the official `google-genai` provider using `GEMINI_API_KEY` and optional `GEMINI_MODEL`; environment variables load from `backend/.env`.
- Local development and tests must not require an API key, network access, or Ollama.
- Use an external provider only when explicitly configured.
- Preserve the 2–3 recipe invariant, Ukrainian output, and vegan ingredient policy. Reject incompatible vegan inputs before invoking the provider.

## Persistence and errors
- Persist saved recipes as a JSON array under `backend/data/saved_recipes.json` using the repository layer.
- Keep writes atomic and preserve unique recipe IDs, UTC timestamps, duplicate protection, and clear HTTP error status codes.

## Backend checks
Run from `backend/`:

```powershell
uv run --no-sync python -m pytest -q
uv run --no-sync python -m mypy app
uv run --no-sync ruff check app test_endpoints.py
uv run --no-sync ruff format --check app test_endpoints.py
```

Ruff is configured as both the linter and formatter. Use `uv run --no-sync ruff format app test_endpoints.py` to apply formatting. Do not claim a check passed if it was not run. Report deprecation warnings and unavailable tools separately.
