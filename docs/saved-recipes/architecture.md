# Кулінарна книга (Saved Recipes) — Архітектура (Full-Stack)

## 1. Загальний огляд

Фіча реалізує персистентне збереження та керування обраними рецептами без зовнішніх баз даних, використовуючи шаблон репозиторію з атомарним записом у локальний JSON-файл (`backend/data/saved_recipes.json`) та реактивне кешування у Redux Toolkit Query на клієнті.

```mermaid
sequenceDiagram
  autonumber
  actor User as Користувач
  participant UI as CookbookPage / Dialog
  participant RTK as RTK Query (recipesApi)
  participant Router as FastAPI Router (/api/saved-recipes)
  participant Service as SavedRecipeService
  participant Repo as SavedRecipeRepository
  participant File as saved_recipes.json

  Note over User,File: Збереження рецепта зі сторінки результатів
  User->>UI: Клікає «Зберегти в кулінарну книгу»
  UI->>RTK: Dispatches saveRecipe(recipeData)
  RTK->>Router: POST /api/saved-recipes (JSON)
  Router->>Service: create_saved_recipe(dto)
  Service->>Repo: add(saved_recipe_in_db)
  Repo->>File: Атомарний запис у файл
  File-->>Repo: Успішно записано
  Repo-->>Service: SavedRecipeInDb
  Service-->>Router: SavedRecipeResponse
  Router-->>RTK: 201 Created
  RTK-->>UI: Інвалідація тегу { type: 'SavedRecipe', id: 'LIST' }

  Note over User,File: Перегляд кулінарної книги
  User->>UI: Переходить на сторінку «Моя кулінарна книга»
  UI->>RTK: useGetSavedRecipesQuery()
  RTK->>Router: GET /api/saved-recipes
  Router->>Service: list_saved_recipes()
  Service->>Repo: get_all()
  Repo->>File: Читання масиву рецептів
  File-->>Repo: JSON Array
  Repo-->>Service: list[SavedRecipeInDb]
  Service-->>Router: list[SavedRecipeResponse]
  Router-->>RTK: 200 OK
  RTK-->>UI: Відображення списку карток

  Note over User,File: Видалення рецепта
  User->>UI: Підтверджує видалення рецепта
  UI->>RTK: deleteSavedRecipe(id)
  RTK->>Router: DELETE /api/saved-recipes/{id}
  Router->>Service: delete_saved_recipe(id)
  Service->>Repo: remove(id)
  Repo->>File: Перезапис файлу без вказаного id
  Router-->>RTK: 204 No Content
  RTK-->>UI: Оновлення кешу, картка видаляється з екрану
```

---

## 2. Frontend-архітектура

### Стек
- **React 19 + TypeScript (Vite)**
- **shadcn/ui** (Dialog, AlertDialog, Card, Button, Badge, ScrollArea)
- **Redux Toolkit (RTK Query)**

### Структура компонентів (`frontend/src/features/saved-recipes/`)

| Файл / Компонент | Роль | Опис |
|------------------|------|------|
| `CookbookPage.tsx` | Головна сторінка книги | Відображає заголовок, лічильник збережених страв, сітку карток або стан порожньої книги. |
| `CookbookPage.tsx` | Сторінка та картки книги | Відображає заголовок, лічильник, список карток із кількістю інгредієнтів або стан порожньої книги. |
| `CookbookPage.tsx` (`RecipeDetailDialog`) | Модальне вікно деталей | Повний перелік інгредієнтів і нумеровані кроки приготування. |
| `CookbookPage.tsx` (`DeleteConfirmDialog`) | Діалог підтвердження | Попереджувальний діалог перед видаленням рецепта. |

### RTK Query API (`src/store/api/recipesApi.ts`)
- Ендпоінти:
  - `getSavedRecipes`: `query<SavedRecipe[], void>` (надає теги `SavedRecipe`, `LIST`)
  - `getSavedRecipeById`: `query<SavedRecipe, string>` (надає тег `SavedRecipe(id)`)
  - `saveRecipe`: `mutation<SavedRecipe, SavedRecipeCreate>` (інвалідує `LIST`)
  - `deleteSavedRecipe`: `mutation<void, string>` (інвалідує `LIST` та `SavedRecipe(id)`)

---

## 3. Backend-архітектура

### Стек
- **FastAPI** + **Pydantic v2**
- **JSON File Store** (`app/utils/json_store.py`)

### Шарівна організація

```mermaid
flowchart LR
  Router["Router\napp/routers/saved_recipes.py"] --> Service["Service\napp/services/saved_recipe_service.py"]
  Service --> Repository["Repository\napp/repositories/saved_recipe_repository.py"]
  Repository --> File["Storage\nbackend/data/saved_recipes.json"]
```

| Шар | Файл | Відповідальність |
|-----|------|------------------|
| Router | `app/routers/saved_recipes.py` | Маршрутизація HTTP-запитів (`GET /api/saved-recipes`, `POST`, `DELETE`), обробка статус-кодів. |
| Service | `app/services/saved_recipe_service.py` | Генерує UUID v4 і час збереження UTC, делегує перевірку дублікатів репозиторію та обробляє відсутній рецепт. |
| Repository | `app/repositories/saved_recipe_repository.py` | Атомарно зберігає JSON-масив і блокує повторні назви без урахування регістру. |
| Models | `app/models/recipe.py` | Pydantic v2 моделі: `SavedRecipeCreate`, `SavedRecipeResponse`, `SavedRecipeInDb`. |

---

## 4. Схема та зберігання даних

### Файл збереження: `backend/data/saved_recipes.json`

```json
[
  {
    "id": "e4b1c28f-7c10-482a-9e77-59b4c05e1921",
    "title": "Гарбузовий суп-пюре з кокосовим молоком",
    "diet_type": "vegan",
    "cooking_time": "до 30 хв",
    "ingredients": [
      "500г очищеного гарбуза",
      "1 середня цибулина",
      "200мл кокосового молока",
      "2 ст. л. оливкової олії",
      "Сіль та перець за смаком"
    ],
    "instructions": [
      "Наріжте гарбуз та цибулю кубиками.",
      "Обсмажте цибулю на олії до прозорості у каструлі.",
      "Додайте гарбуз, залийте невеликою кількістю води та варіть 15 хвилин.",
      "Збийте суп блендером до однорідності, влийте кокосове молоко та прогрійте 2 хвилини."
    ],
    "saved_at": "2026-09-22T10:15:00Z"
  }
]
```

---

## 5. Моделі даних (Data Contracts)

### Backend (Pydantic v2)
```python
from datetime import datetime
from pydantic import BaseModel, Field
from app.types.recipe import DietType

class SavedRecipeCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    diet_type: DietType
    cooking_time: str = Field(..., max_length=50)
    ingredients: list[str] = Field(..., min_length=1)
    instructions: list[str] = Field(..., min_length=1)

class SavedRecipeResponse(SavedRecipeCreate):
    id: str
    saved_at: datetime

class SavedRecipeInDb(SavedRecipeResponse):
    pass
```

### Frontend (TypeScript)
```typescript
import { DietType } from './recipe';

export interface SavedRecipeCreate {
  title: string;
  diet_type: DietType;
  cooking_time: string;
  ingredients: string[];
  instructions: string[];
}

export interface SavedRecipe extends SavedRecipeCreate {
  id: string;
  saved_at: string;
}
```

---

## 6. Ендпоінти API

| Метод | Шлях | Тіло запиту | Статус-код | Опис |
|-------|------|-------------|------------|------|
| GET | `/api/saved-recipes` | — | `200 OK` | Отримати повний список збережених рецептів |
| GET | `/api/saved-recipes/{id}` | — | `200 OK` / `404 Not Found` | Отримати детальну інформацію про один збережений рецепт |
| POST | `/api/saved-recipes` | `SavedRecipeCreate` | `201 Created` / `409 Conflict` / `422` | Додати рецепт; повторна назва відхиляється |
| DELETE | `/api/saved-recipes/{id}` | — | `204 No Content` / `404 Not Found` | Видалити рецепт з книги за його ID |

