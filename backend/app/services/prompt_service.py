from app.models.recipe import RecipeGenerationRequest


class PromptService:
    """Service for building LLM prompts for recipe generation."""

    SYSTEM_PROMPT = """Ти — професійний, креативний шеф-кухар та кулінарний експерт сервісу «SmartChef».
Твоє завдання — запропонувати користувачеві рівно 2 або 3 практичні, апетитні варіанти страв на основі наданих інгредієнтів.

Правила:
1. Мова генерації: Тільки українська мова.
2. Суворо дотримуйся вказаного типу харчування:
    - Якщо тип "vegan" («Веганське»): СУВОРО ЗАБОРОНЕНО використовувати м'ясо, птицю, рибу, морепродукти, яйця, молоко, сир, масло, сметану, мед або будь-які інгредієнти тваринного походження.
   - Якщо тип "regular" («Звичайне»): дозволені будь-які стандартні продукти.
3. Використовуй надані користувачем продукти як ключові інгредієнти. Можна додавати лише базові кухонні приправи (сіль, перець, вода, олія).
4. Якщо вказано ліміт часу, рецепт має реально готуватися у межах цього часу.
5. Повертай відповідь виключно у форматі JSON згідно з наданою схемою. Масив "recipes" повинен містити від 2 до 3 рецептів.
6. Жодного стороннього вступного чи завершального тексту markdown поза межами JSON."""

    def build_system_prompt(self) -> str:
        """Build the system prompt for the LLM."""
        return self.SYSTEM_PROMPT

    def build_user_prompt(self, request: RecipeGenerationRequest) -> str:
        """Build the user prompt based on the request."""
        prompt = f"Наявні продукти: {request.ingredients}\n"
        prompt += f"Тип харчування: {request.diet_type.value}\n"

        if request.cooking_time:
            prompt += f"Бажаний час приготування: {request.cooking_time}\n"
        else:
            prompt += "Бажаний час приготування: не має значення\n"

        prompt += (
            "\nСтвори 2-3 відповідні страви та поверни їх у валідному JSON-форматі."
        )

        return prompt

    def get_json_schema(self) -> dict:
        """Return the JSON schema for structured output."""
        return {
            "name": "recipe_generation_response",
            "strict": True,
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
                                "title": {
                                    "type": "string",
                                    "description": "Апетитна назва страви українською",
                                },
                                "diet_type": {
                                    "type": "string",
                                    "enum": ["regular", "vegan"],
                                },
                                "cooking_time": {
                                    "type": "string",
                                    "description": "Орієнтовний час, наприклад '25 хв'",
                                },
                                "ingredients": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "Список необхідних інгредієнтів з пропорціями",
                                },
                                "instructions": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "Покрокові зрозумілі інструкції приготування",
                                },
                            },
                            "required": [
                                "title",
                                "diet_type",
                                "cooking_time",
                                "ingredients",
                                "instructions",
                            ],
                            "additionalProperties": False,
                        },
                    }
                },
                "required": ["recipes"],
                "additionalProperties": False,
            },
        }
