# Recipe Generation API

Base path: `/api`

## `POST /recipes/generate`

Generates recipe options from the submitted ingredients, diet, and optional cooking-time preference. Configure `LLM_PROVIDER=gemini` and `GEMINI_API_KEY` in `backend/.env` to use the official Google `google-genai` SDK with structured JSON output. `GEMINI_MODEL` selects the model and defaults to `gemini-3.5-flash-lite`. The backend loads environment variables from `.env`; without an explicit provider configuration, the deterministic local `StubLLMClient` remains the default. `LLM_PROVIDER=openai-compatible` is also supported.

### Request

```json
{
  "ingredients": "квасоля, шпинат, помідори",
  "diet_type": "vegan",
  "cooking_time": "до 30 хв"
}
```

- `ingredients`: required string, 3–500 characters after trimming.
- `diet_type`: `regular` or `vegan`; defaults to `regular`.
- `cooking_time`: optional string, maximum 50 characters.

### Success response (`200 OK`)

`RecipeGenerationResponse` has exactly 2–3 items in `recipes`. Each item includes `title`, `diet_type`, `cooking_time`, `ingredients` (non-empty strings), and `instructions` (3–6 non-empty steps).

### Errors

- `400 Bad Request`: the vegan diet is selected but the submitted ingredients include animal-derived products. The response `detail` names the conflicting ingredients and asks the user to change them or disable the vegan filter.
- `422 Unprocessable Entity`: invalid request schema or input.
- `502 Bad Gateway`: the provider returned an invalid response or generated recipes that do not match the selected dietary constraints. The response uses a safe Ukrainian message and does not expose provider diagnostics.
- `503 Service Unavailable`: Gemini rate limit or temporary provider outage. Retry the request after a short delay.
- `504 Gateway Timeout`: Gemini did not respond within 30 seconds; the UI also applies a 35-second request timeout so the loading state always ends with a retryable error.

The service validates recipe count, selected diet, and common animal-derived terms in vegan recipe text before returning data. This keyword guard is a defense-in-depth check, not a formal guarantee of allergen safety.
