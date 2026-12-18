---
name: backend
description: "Use when implementing, debugging, or verifying SmartChef FastAPI, Pydantic, JSON persistence, recipe generation, or backend tests."
---

# Backend Development

1. Read `.agents/rules/backend.md` and the relevant feature API/architecture docs before editing.
2. Keep routers, services, repositories, models, and provider adapters in their existing layers; inject dependencies with FastAPI `Depends`.
3. Preserve the default `StubLLMClient`, Ukrainian recipe output, 2–3 recipe count, and vegan input/output validation.
4. Add focused pytest coverage for API status codes, service behavior, and persistence.
5. From `backend/`, run `uv run --no-sync python -m pytest -q`, `uv run --no-sync python -m mypy app`, and `uv run --no-sync ruff check app test_endpoints.py`.
6. Report failing checks, warnings, and unavailable tools separately; never claim an unrun check passed.

## Prompt output evaluation

When changing prompts, generated recipes, or dietary constraints, run the bundled evaluator from the repository root:

```powershell
node .agents/skills/backend/scripts/eval_prompt.js --test
node .agents/skills/backend/scripts/eval_prompt.js path/to/response.json
```

It validates the 2–3 recipe count, Ukrainian text, schema fields, 3–6 instructions, and common vegan ingredient violations.
