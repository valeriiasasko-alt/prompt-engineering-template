---
applyTo:
  - "frontend/src/**"
---

# SmartChef — UI & Language Guidelines

These rules govern the user interface, language standards, and user flow requirements from `docs/brd.txt`.

## 1. Primary Interface Language: Ukrainian
- **User-Facing Strings**: All UI text, form labels, placeholders, buttons, badges, notifications, dialogs, and error messages MUST be in Ukrainian.
- Examples of required UI labels:
  - Input: *«Список продуктів»*, *«Наприклад: курка, яйця, картопля, помідори»*
  - Diet options: *«Звичайне»*, *«Веганське»*
  - Cooking time: *«Час приготування (необов'язково)»*, *«до 30 хв»*
  - Action buttons: *«Згенерувати рецепти»*, *«Зберегти в кулінарну книгу»*, *«Спробувати ще раз»*, *«Видалити»*
  - Section title: *«Моя кулінарна книга»*
  - Empty states: *«У вас поки немає збережених рецептів»*, *«Знайдіть перші ідеї за допомогою генератора!»*

## 2. Authentication Policy
- **No Authentication Required**: As specified in `docs/brd.txt` (Section 2), the application has no authentication or login screens.
- Do NOT implement sign-in, sign-up, JWT validation, or user account models.
- Data persistence is handled locally via backend JSON array storage (`backend/data/saved_recipes.json`).

## 3. User Experience & Navigation Flow
- **Page 1 (Home / Search)**: Clean, intuitive form for ingredients, diet filter, and optional cook time.
- **Page 2 (Results)**: Visual grid displaying 2–3 cards with diet badges, ingredients list, instructions, "Зберегти в кулінарну книгу", and "Спробувати ще раз" buttons.
- **Page 3 (Saved Recipes / Cookbook)**: Grid of saved cards, full detail modal dialog, and deletion confirmation dialog.
- Responsive design with shadcn/ui components and accessible buttons.
