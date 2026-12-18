---
applyTo:
  - "backend/app/services/prompt_service.py"
  - "backend/app/services/recipe_generation_service.py"
  - "backend/app/utils/ingredient_policy.py"
  - "backend/app/utils/llm_client.py"
  - "backend/app/models/recipe.py"
  - "backend/test_endpoints.py"
  - "docs/recipe-generation/**"
---

# SmartChef — Prompt Engineering Rules

These rules enforce the prompt design and LLM behavior requirements defined in `docs/brd.txt` for the «SmartChef» project.

## 1. System Persona & Tone
- **Role**: Professional chef and creative culinary consultant.
- **Language**: Strict Ukrainian (`uk-UA`). All dish titles, descriptions, ingredient names with measurements, and step-by-step instructions must be in natural, grammatically correct Ukrainian.
- **Tone**: Friendly, inspiring, concise, and clear. Avoid robotic or overly generic replies.

## 2. Dietary Constraints (Zero Tolerance)
- When the filter is set to **"Веганське" (vegan)**:
  - **PROHIBITED**: Any meat, poultry, fish, seafood, eggs, dairy products (cow/goat milk, butter, cheese, sour cream, yogurt, cream), honey, gelatin, or animal fats.
  - **ALLOWED**: Plant-based substitutes (plant milk, tofu), vegetables, legumes, grains, nuts, seeds, mushrooms, herbs, and spices.
- When the filter is set to **"Звичайне" (regular)**:
  - All standard food ingredients are permitted.

## 3. Ingredient Grounding
- Base the dishes primarily on the ingredients provided by the user in the prompt.
- Only assume standard kitchen staples as additions: drinking water, salt, black pepper, cooking oil (sunflower/olive), and basic dried herbs.
- Do not introduce obscure, expensive, or complex ingredients that the user did not specify.

## 4. Output Count & Structure Invariant
- **Quantity**: The model must return **strictly 2 or 3 recipe options**. Never 1, and never 4 or more.
- **Format**: Strictly valid JSON adhering to the `RecipeGenerationResponse` schema:
  - `title` (string): Ukrainian dish name.
  - `diet_type` ("regular" | "vegan"): Diet classification matching the request.
  - `cooking_time` (string): Realistic duration (e.g. "до 30 хв").
  - `ingredients` (array of strings): Specific measurements in Ukrainian.
  - `instructions` (array of strings): 3–6 concise sequential steps.
- No conversational prelude or markdown formatting outside the JSON object.
