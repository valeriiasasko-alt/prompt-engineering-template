# SmartChef Backend API

FastAPI backend for SmartChef - AI Recipe Generator application.

## Features

- **Recipe Generation** - Generate 2-3 recipes via LLM based on user ingredients and dietary preferences
- **Saved Recipes** - Save and manage favorite recipes in a local cookbook

## API Endpoints

### Recipes

- `POST /api/recipes/generate` - Generate recipes using AI

### Saved Recipes

- `GET /api/saved-recipes` - List all saved recipes
- `GET /api/saved-recipes/{id}` - Get a specific saved recipe
- `POST /api/saved-recipes` - Save a new recipe
- `DELETE /api/saved-recipes/{id}` - Delete a saved recipe

## Development

```bash
cd backend
uv sync
uv run dev
```

The API will be available at `http://localhost:8001`.

Recipe generation supports Google's Gemini Developer API through the official `google-genai` SDK, using structured JSON output. To enable it locally, copy `.env.example` to `.env`, set `LLM_PROVIDER=gemini`, and provide a valid `GEMINI_API_KEY` from Google AI Studio. `GEMINI_MODEL` is configurable and defaults to `gemini-3.5-flash-lite`.

When `LLM_PROVIDER` is unset, the deterministic local stub is used; set `LLM_PROVIDER=stub` to select it explicitly for offline development and tests. An OpenAI-compatible provider can also be selected with `LLM_PROVIDER=openai-compatible`, `OPENAI_API_KEY`, and optionally `OPENAI_BASE_URL` and `OPENAI_MODEL`.

Run the backend tests with:

```bash
uv run pytest
```

## AI Generation Benchmark

Start the backend, then run the SmartChef golden dataset against its API:

```bash
python benchmarks/run_benchmark.py
```

The benchmark checks expected HTTP statuses and recipe keywords, then reuses the
SmartChef output evaluator for recipe count, schema, Ukrainian text, and vegan
ingredient checks. It sends five generation requests when using a live provider
and may consume that provider's quota. Use `--base-url` or `--timeout` to override
the default endpoint or request timeout.

Run type, lint, and formatting checks with:

```bash
uv run --no-sync python -m mypy app
uv run --no-sync ruff check app test_endpoints.py
uv run --no-sync ruff format --check app test_endpoints.py
```

Use `uv run --no-sync ruff format app test_endpoints.py` to apply formatting.

## Data Storage

Saved recipes are stored persistently as a JSON array in `backend/data/saved_recipes.json`. Generated recipes are returned by the API and are not stored unless the user saves them.
