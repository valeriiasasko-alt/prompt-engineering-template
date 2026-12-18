# SmartChef — Project Rules & Guidelines

This project implements **«SmartChef» — AI Generator рецептів** based on [docs/brd.txt](file:///docs/brd.txt).

## Mandatory Core Rules

1. **Frontend Language & Interface**:
   - All user-facing UI labels, placeholders, errors, and generated recipes must be in **Ukrainian**.
   - No authentication is required.
   - See detailed frontend rules in [.agents/rules/frontend.md](.agents/rules/frontend.md) and language policy in [.agents/rules/smartchef-ui-language.md](.agents/rules/smartchef-ui-language.md).

2. **Prompt Engineering & Dietary Constraints**:
   - System persona: Professional Ukrainian chef.
   - When diet is **"Веганське" (vegan)**: strictly NO meat, poultry, fish, seafood, eggs, dairy, honey, gelatin, or animal products.
   - LLM generation output must contain **strictly 2 to 3 recipe options** formatted in structured JSON.
   - See detailed guidelines in [.agents/rules/smartchef-prompt-engineering.md](.agents/rules/smartchef-prompt-engineering.md) and the backend layer rules in [.agents/rules/backend.md](.agents/rules/backend.md).

3. **Architecture & Layering**:
   - Backend: Layered FastAPI with Pydantic v2 schemas and JSON file persistence in `backend/data/`.
   - Frontend: React 19 + TypeScript + shadcn/ui + RTK Query in `src/features/<feature>/`.
   - Documentation: One consolidated folder per feature in `docs/<feature>/`.
   - See detailed guidelines in [.agents/rules/backend.md](.agents/rules/backend.md) and [.agents/rules/frontend.md](.agents/rules/frontend.md).

