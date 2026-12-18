# Генерація рецептів (Recipe Generation) — Архітектура (Full-Stack)

## 1. Загальний огляд

Фіча реалізує повний повностековий цикл взаємодії користувача з великою мовною моделлю (LLM): від введення інгредієнтів у клієнтському інтерфейсі до виконання промпту бекенд-сервісом, структурованого парсингу та відмальовки кулінарних карток.

```mermaid
sequenceDiagram
  autonumber
  actor User as Користувач (Браузер)
  participant UI as RecipeSearchForm / ResultsView
  participant RTK as RTK Query (recipesApi)
  participant Router as FastAPI Router (/api/recipes/generate)
  participant Service as RecipeGenerationService
  participant Prompt as PromptEngine / LLM Client
  participant LLM as Gemini (google-genai), StubLLMClient, or OpenAI-compatible provider

  User->>UI: Вводить інгредієнти, обирає дієту, натискає «Згенерувати»
  UI->>RTK: Dispatches generateRecipes({ ingredients, diet_type, cooking_time })
  RTK->>Router: HTTP POST /api/recipes/generate (JSON)
  Router->>Service: generate_recipes(request_dto)
  Service->>Prompt: build_system_prompt() & build_user_prompt(data)
  Prompt->>LLM: Structured generation (JSON schema)
  LLM-->>Prompt: Raw JSON payload with 2-3 recipes
  Prompt-->>Service: Validated Pydantic models (RecipeGenerationResponse)
  Service-->>Router: Response DTO
  Router-->>RTK: 200 OK + RecipeGenerationResponse JSON
  RTK-->>UI: Cache response, updates view to Results Page
  UI-->>User: Відображає 2-3 картки страв з кнопками «Зберегти» та «Спробувати ще»
```

---

## 2. Frontend-архітектура

### Стек
- **React 19 + TypeScript (Vite)**
- **shadcn/ui** (Button, Card, Badge, RadioGroup/Select, Textarea, Skeleton)
- **Redux Toolkit**: RTK Query для асинхронних запитів, slice для збереження поточного стану пошуку та навігації.

### Структура модулів (`frontend/src/features/recipe-generation/`)

| Файл / Компонент | Роль | Опис |
|------------------|------|------|
| `RecipeGeneratorPage.tsx` | Контейнер сторінки | Керує станом відображення: форма пошуку (Сторінка 1) або екран результатів (Сторінка 2). |
| `components/RecipeSearchForm.tsx` | Форма вводу | Поле вводу інгредієнтів, радіо-кнопки вибору дієти («Звичайне» / «Веганське»), поле часу приготування, локальна перевірка веганських обмежень до сабміту та передача інших перевірок на бекенд. |
| `components/RecipeResultsView.tsx` | Екран результатів | Сітка 2–3 карток згенерованих страв, кнопка повернення «Спробувати ще раз». |
| `components/RecipeCard.tsx` | Картка страви | Назва страви, дієтичний бейдж, список інгредієнтів, нумеровані кроки приготування, кнопка «Зберегти в кулінарну книгу». |
| `components/RecipeResultsView.tsx` (`RecipeLoadingState`) | Індикатор завантаження | Скелетони карток та анімоване кулінарне повідомлення під час генерації. |

### Управління станом та API
- **RTK Query API** (`src/store/api/recipesApi.ts`):
  - Ендпоінт: `generateRecipes` (`mutation<RecipeGenerationResponse, RecipeGenerationRequest>`).
- **Слайс інтерфейсу** (`src/store/slices/appSlice.ts`):
  - Зберігає поточні критерії пошуку (`ingredients`, `dietType`, `cookingTime`), щоб при кліку «Спробувати ще раз» дані користувача не скидалися.

---

## 3. Backend-архітектура

### Стек
- **FastAPI** + **Pydantic v2**
- **LLM Client Adapter**: `GeminiLLMClient` з офіційним SDK `google-genai` для структурованої JSON-відповіді; `StubLLMClient` залишається доступним для тестів та offline-розробки, OpenAI-сумісний клієнт також підтримується.

Провайдер обирається через `LLM_PROVIDER`: значення `gemini` використовує `GEMINI_API_KEY` і модель із `GEMINI_MODEL` (за замовчуванням `gemini-3.5-flash-lite`); якщо провайдер не заданий, використовується детермінований `StubLLMClient`. Змінні завантажуються з `backend/.env`.

### Схема шарів

```mermaid
flowchart TD
  R["Router: app/routers/recipes.py\n(POST /api/recipes/generate)"]
  S["Service: app/services/recipe_generation_service.py"]
  P["Prompt Engine: app/services/prompt_service.py"]
  M["LLM Provider Adapter: app/utils/llm_client.py"]
  
  R --> S
  S --> P
  P --> M
```

| Шар | Файл | Відповідальність |
|-----|------|------------------|
| Router | `app/routers/recipes.py` | Приймає HTTP POST, валідує Pydantic-схему `RecipeGenerationRequest`, викликає сервіс. |
| Service | `app/services/recipe_generation_service.py` | До виклику LLM відхиляє тваринні інгредієнти у веганському запиті, оркеструє генерацію та перевіряє тип і склад кожного рецепта у відповіді (2–3 варіанти). |
| Prompt Engine | `app/services/prompt_service.py` | Формує системний промпт шеф-кухаря, інструкції за обмеженнями дієти, збирає повідомлення. |
| LLM Client | `app/utils/llm_client.py` | Абстракція над `GeminiLLMClient` (офіційний `google-genai`, JSON structured output), локальним `StubLLMClient` та OpenAI-сумісним провайдером. |
| Models | `app/models/recipe.py` | Моделі запиту та відповіді (`RecipeGenerationRequest`, `GeneratedRecipe`, `RecipeGenerationResponse`). |
| Types | `app/types/recipe.py` | Перелічення `DietType = "regular" | "vegan"`. |

---

## 4. Специфікація Prompt Engineering

### 4.1. Системний промпт (System Prompt)
```text
Ти — професійний, креативний шеф-кухар та кулінарний експерт сервісу «SmartChef».
Твоє завдання — запропонувати користувачеві рівно 2 або 3 практичні, апетитні варіанти страв на основі наданих інгредієнтів.

Правила:
1. Мова генерації: Тільки українська мова.
2. Суворо дотримуйся вказаного типу харчування:
   - Якщо тип "vegan" («Веганське»): СУВОРО ЗАБОРОНЕНО використовувати м'ясо, птицю, рибу, морепродукти, яйця, молоко, сир, масло, сметану, мед або будь-які інгредієнти тваринного походження.
   - Якщо тип "regular" («Звичайне»): дозволені будь-які стандартні продукти.
3. Використовуй надані користувачем продукти як ключові інгредієнти. Можна додавати лише базові кухонні приправи (сіль, перець, вода, олія).
4. Якщо вказано ліміт часу, рецепт має реально готуватися у межах цього часу.
5. Повертай відповідь виключно у форматі JSON згідно з наданою схемою. Масив "recipes" повинен містити від 2 до 3 рецептів.
```

### 4.2. Шаблон користувацького промпту (User Prompt Template)
```text
Наявні продукти: {ingredients}
Тип харчування: {diet_type}
Бажаний час приготування: {cooking_time | "не має значення"}

Створи 2-3 відповідні страви та поверни їх у валідному JSON-форматі.
```

### 4.3. JSON Schema (Structured Output)
```json
{
  "name": "recipe_generation_response",
  "strict": true,
  "schema": {
    "type": "object",
    "properties": {
      "recipes": {
        "type": "array",
        "minItems": 2,
        "maxItems": 3,
        "items": {
          "type": "object",
          "properties": {
            "title": { "type": "string", "description": "Апетитна назва страви українською" },
            "diet_type": { "type": "string", "enum": ["regular", "vegan"] },
            "cooking_time": { "type": "string", "description": "Орієнтовний час, наприклад '25 хв'" },
            "ingredients": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Список необхідних інгредієнтів з пропорціями"
            },
            "instructions": {
              "type": "array",
              "minItems": 3,
              "maxItems": 6,
              "items": { "type": "string" },
              "description": "Покрокові зрозумілі інструкції приготування"
            }
          },
          "required": ["title", "diet_type", "cooking_time", "ingredients", "instructions"],
          "additionalProperties": false
        }
      }
    },
    "required": ["recipes"],
    "additionalProperties": false
  }
}
```

---

## 5. Моделі даних (Data Contracts)

### Backend (Pydantic v2)
```python
from enum import Enum
from pydantic import BaseModel, Field

class DietType(str, Enum):
    REGULAR = "regular"
    VEGAN = "vegan"

class RecipeGenerationRequest(BaseModel):
    ingredients: str = Field(..., min_length=3, max_length=500, description="Перелік наявних продуктів")
    diet_type: DietType = Field(default=DietType.REGULAR, description="Звичайне або веганське")
    cooking_time: str | None = Field(default=None, max_length=50, description="Бажаний час приготування")

class GeneratedRecipe(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    diet_type: DietType
    cooking_time: str
    ingredients: list[str] = Field(..., min_length=1)
    instructions: list[str] = Field(..., min_length=3, max_length=6)

class RecipeGenerationResponse(BaseModel):
    recipes: list[GeneratedRecipe] = Field(..., min_length=2, max_length=3)
```

### Frontend (TypeScript)
```typescript
export type DietType = 'regular' | 'vegan';

export interface RecipeGenerationRequest {
  ingredients: string;
  diet_type: DietType;
  cooking_time?: string;
}

export interface GeneratedRecipe {
  title: string;
  diet_type: DietType;
  cooking_time: string;
  ingredients: string[];
  instructions: string[];
}

export interface RecipeGenerationResponse {
  recipes: GeneratedRecipe[];
}
```

---

## 6. Ендпоінти API

| Метод | Шлях | Тіло запиту | Відповідь | Коди помилок | Опис |
|-------|------|-------------|-----------|--------------|------|
| POST | `/api/recipes/generate` | `RecipeGenerationRequest` | `RecipeGenerationResponse` | `422` (валідація), `502` (помилка LLM), `504` (таймаут) | Генерація 2–3 страв на базі ШІ |
