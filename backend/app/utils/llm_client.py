import asyncio
import os
from typing import Protocol, TypeVar

import httpx
from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel

from app.utils.ingredient_policy import (
    VeganIngredientConflictError,
    find_animal_ingredients,
    parse_ingredients,
)
from app.utils.paths import get_backend_root

load_dotenv(get_backend_root() / ".env")

ResponseT = TypeVar("ResponseT", bound=BaseModel)
GEMINI_REQUEST_TIMEOUT_SECONDS = 30.0


class LLMClient(Protocol):
    """Protocol for LLM client adapters."""

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        response_format: type[ResponseT],
    ) -> ResponseT:
        """Generate a response from the LLM."""
        ...


class LLMConfigurationError(RuntimeError):
    """Raised when the LLM provider is not configured."""


class LLMTimeoutError(RuntimeError):
    """Raised when the LLM provider does not respond before its timeout."""


class LLMUnavailableError(RuntimeError):
    """Raised when an external LLM provider is temporarily unavailable."""


class GeminiLLMClient:
    """Generate structured recipes through the Google Gemini Developer API."""

    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        response_format: type[ResponseT],
    ) -> ResponseT:
        if not self.api_key or self.api_key == "ВАШ_КЛЮЧ_СЮДИ":
            raise LLMConfigurationError(
                "Set a valid GEMINI_API_KEY in backend/.env to use Gemini"
            )
        if not self.model:
            raise LLMConfigurationError("GEMINI_MODEL must not be empty")

        try:
            async with genai.Client(api_key=self.api_key).aio as client:
                response = await asyncio.wait_for(
                    client.models.generate_content(
                        model=self.model,
                        contents=user_prompt,
                        config=types.GenerateContentConfig(
                            system_instruction=system_prompt,
                            response_mime_type="application/json",
                            response_schema=response_format,
                        ),
                    ),
                    timeout=GEMINI_REQUEST_TIMEOUT_SECONDS,
                )
        except genai_errors.APIError as error:
            if error.code == 429 or error.code >= 500:
                raise LLMUnavailableError(
                    "Gemini is temporarily unavailable"
                ) from error
            raise
        except TimeoutError as error:
            raise LLMTimeoutError(
                "Gemini did not respond within "
                f"{GEMINI_REQUEST_TIMEOUT_SECONDS:g} seconds"
            ) from error

        content = response.text
        if not isinstance(content, str) or not content.strip():
            raise ValueError("Gemini returned an empty response")
        return response_format.model_validate_json(content)


class StubLLMClient:
    """Generate deterministic local recipes for development without an LLM."""

    PROTEIN_TERMS = (
        "куряч",
        "курк",
        "індич",
        "свин",
        "ялович",
        "теля",
        "баранин",
        "м'яс",
        "м’яс",
        "мяс",
        "риба",
        "риб",
        "лосос",
        "тунц",
        "кревет",
        "кальмар",
        "морепродукт",
    )
    GRAIN_TERMS = (
        "греч",
        "рис",
        "вівсян",
        "пшоно",
        "перлов",
        "булгур",
        "кіноа",
        "кус-кус",
        "макарон",
        "спагет",
        "локшин",
        "паст",
    )
    VEGETABLE_TERMS = (
        "огір",
        "помідор",
        "томат",
        "капуст",
        "редиск",
        "салат",
        "шпинат",
        "зелень",
        "перець",
        "моркв",
        "цибул",
        "часник",
        "авокадо",
        "картоп",
        "гриб",
        "кабач",
        "баклажан",
        "гарбуз",
        "броколі",
        "цвітн",
        "буряк",
        "кукурудз",
    )
    SAUCE_TERMS = (
        "кетчуп",
        "майонез",
        "соус",
        "гірчиц",
        "аджик",
        "паста",
        "олія",
        "масло",
        "сіль",
        "перець",
        "спеці",
        "приправа",
        "оцет",
        "соєвий соус",
    )
    PROTEIN_TITLE_FORMS = (
        (("куряч", "курк"), "Запечена курка", "курятиною"),
        (("індич",), "Запечена індичка", "індичатиною"),
        (("свин",), "Запечена свинина", "свининою"),
        (("ялович",), "Запечена яловичина", "яловичиною"),
        (
            ("риба", "риб", "лосос", "тунц", "кревет", "кальмар"),
            "Запечена риба",
            "рибою",
        ),
        (("м'яс", "м’яс", "мяс", "теля", "баранин"), "Запечене м'ясо", "м'ясом"),
    )

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        response_format: type[ResponseT],
    ) -> ResponseT:
        del system_prompt
        values: dict[str, str] = {}
        for line in user_prompt.splitlines():
            key, separator, value = line.partition(":")
            if separator:
                values[key.strip()] = value.strip()

        is_vegan = values.get("Тип харчування") == "vegan"
        ingredients = parse_ingredients(values.get("Наявні продукти", ""))
        if is_vegan:
            conflicting_ingredients = find_animal_ingredients(ingredients)
            if conflicting_ingredients:
                raise VeganIngredientConflictError(conflicting_ingredients)
        if not ingredients:
            ingredients = (
                ["квасоля", "картопля"] if is_vegan else ["картопля", "помідори"]
            )
        ingredients = [self._capitalize_first_letter(item) for item in ingredients]

        diet_type = "vegan" if is_vegan else "regular"
        cooking_time = values.get("Бажаний час приготування", "")
        if not cooking_time or cooking_time == "не має значення":
            cooking_time = "до 30 хв"

        categories = self._classify_ingredients(ingredients)
        titles = self._recipe_titles(categories, ingredients)
        recipe_specs = [
            {
                "title": title,
                "diet_type": diet_type,
                "cooking_time": cooking_time,
                "ingredients": ingredients,
                "instructions": self._build_instructions(categories, index),
            }
            for index, title in enumerate(titles)
        ]

        return response_format.model_validate({"recipes": recipe_specs})

    @staticmethod
    def _capitalize_first_letter(value: str) -> str:
        for index, character in enumerate(value):
            if character.isalpha():
                return f"{value[:index]}{character.upper()}{value[index + 1 :]}"
        return value

    @classmethod
    def _classify_ingredients(cls, ingredients: list[str]) -> dict[str, list[str]]:
        categories: dict[str, list[str]] = {
            "proteins": [],
            "grains": [],
            "vegetables": [],
            "sauces": [],
            "other": [],
        }
        for ingredient in ingredients:
            normalized = ingredient.casefold()
            matched = False
            for category, terms in (
                ("proteins", cls.PROTEIN_TERMS),
                ("grains", cls.GRAIN_TERMS),
                ("vegetables", cls.VEGETABLE_TERMS),
                ("sauces", cls.SAUCE_TERMS),
            ):
                if any(term in normalized for term in terms):
                    categories[category].append(ingredient)
                    matched = True
            if not matched:
                categories["other"].append(ingredient)
        return categories

    @classmethod
    def _protein_forms(cls, proteins: list[str]) -> tuple[str, str]:
        normalized = " ".join(proteins).casefold()
        for terms, title_form, instrumental in cls.PROTEIN_TITLE_FORMS:
            if any(term in normalized for term in terms):
                return title_form, instrumental
        return "Запечене м'ясо", "м'ясом"

    @classmethod
    def _recipe_titles(
        cls, categories: dict[str, list[str]], ingredients: list[str]
    ) -> list[str]:
        proteins = categories["proteins"]
        grains = categories["grains"]
        vegetables = categories["vegetables"]
        if proteins:
            protein_name, protein_instrumental = cls._protein_forms(proteins)
            if grains or vegetables:
                options = [
                    f"{protein_name} з гарніром",
                    f"Соковита пательня з {protein_instrumental} та соусом",
                ]
            else:
                options = [
                    f"{protein_name} з ароматною скоринкою",
                    f"Соковита пательня з {protein_instrumental} та соусом",
                ]
        elif vegetables and not grains:
            options = [
                "Свіжий вітамінний салат",
                "Овочеве асорті з заправкою",
            ]
        elif grains:
            options = [
                "Домашня запіканка з поживним гарніром",
                "Ароматна страва з крупою та овочами",
                "Затишна домашня страва з гарніром",
            ]
        else:
            options = [
                "Домашня запіканка",
                "Авторська страва від шефа",
                "Тепле овочеве рагу",
            ]

        rotation = sum(ord(character) for character in "|".join(ingredients)) % len(
            options
        )
        rotated = options[rotation:] + options[:rotation]
        return rotated[:2]

    @staticmethod
    def _build_instructions(
        categories: dict[str, list[str]], variant: int
    ) -> list[str]:
        proteins = categories["proteins"]
        grains = categories["grains"]
        vegetables = categories["vegetables"]
        sauces = categories["sauces"]

        if proteins and grains:
            return [
                "Промийте крупу та поставте варитися відповідно до часу на пакованні.",
                "Наріжте білкову основу на порційні шматочки й приправте за смаком.",
                "Обсмажте або запечіть основу до повної готовності, не пересушуючи.",
                "Подавайте на гарнірі; соус і свіжі овочі додайте перед подачею.",
            ]
        if proteins:
            protein_action = (
                "Запечіть білкову основу в розігрітій духовці до повної готовності."
                if variant == 0
                else "Обсмажте основу на добре розігрітій пательні з обох боків до готовності."
            )
            return [
                "Підготуйте білкову основу: за потреби наріжте її порційно та приправте.",
                protein_action,
                "Додайте овочі або гарнір і готуйте разом лише до їхньої м'якості.",
                "Зніміть з вогню, додайте соус наприкінці та подавайте гарячим.",
            ]
        if vegetables and not grains:
            if variant == 0:
                return [
                    "Промийте свіжі овочі та обсушіть їх чистим рушником.",
                    "Наріжте тверді овочі тонко, а м'які — великими шматочками.",
                    "Окремо змішайте соус або заправку та спробуйте її на смак.",
                    "З'єднайте овочі із заправкою безпосередньо перед подачею.",
                ]
            return [
                "Переберіть зелень, промийте овочі холодною водою та ретельно обсушіть.",
                "Нашаткуйте капусту або наріжте овочі тонкими скибочками.",
                "Збийте заправку виделкою до однорідності й відкоригуйте смак.",
                "Полийте овочі заправкою, легко перемішайте та подавайте хрусткими.",
            ]
        if grains:
            grain_action = (
                "Зваріть крупу у підсоленій воді до м'якості та злийте зайву рідину."
                if variant == 0
                else "Відваріть макарони до стану аль денте й залиште трохи води від варіння."
            )
            return [
                "Підготуйте крупу або макарони відповідно до вказівок на пакованні.",
                grain_action,
                "Швидко прогрійте овочі на пательні або додайте їх до готового гарніру.",
                "Вмішайте соус наприкінці та подавайте, поки страва гаряча.",
            ]
        if sauces:
            return [
                "Розкладіть продукти за групами; соус і спеції поки відставте.",
                "Наріжте тверді продукти однаковими шматочками для рівномірного приготування.",
                "Обсмажте або прогрійте основу на середньому вогні до готовності.",
                "Додайте соус чи спеції наприкінці, перемішайте та подавайте теплою.",
            ]
        return [
            "Промийте продукти, яким потрібне миття, та підготуйте робочу поверхню.",
            "Наріжте або розділіть продукти на зручні для приготування частини.",
            "Приготуйте основу на пательні чи в каструлі до м'якості, за потреби додавши трохи води.",
            "Спробуйте страву, скоригуйте приправи й подавайте одразу.",
        ]


class OpenAICompatibleLLMClient:
    """Small adapter for OpenAI-compatible chat-completions APIs."""

    def __init__(self) -> None:
        self.api_key = os.getenv("OPENAI_API_KEY", "").strip()
        self.base_url = os.getenv(
            "OPENAI_BASE_URL", "https://api.openai.com/v1"
        ).rstrip("/")
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        response_format: type[ResponseT],
    ) -> ResponseT:
        if not self.api_key:
            raise LLMConfigurationError("OPENAI_API_KEY is not configured")

        schema = response_format.model_json_schema()
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": response_format.__name__.lower(),
                    "strict": True,
                    "schema": schema,
                },
            },
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json=payload,
                )
                response.raise_for_status()
        except httpx.TimeoutException as error:
            raise LLMTimeoutError("The LLM provider timed out") from error

        content = response.json()["choices"][0]["message"]["content"]
        if not isinstance(content, str) or not content.strip():
            raise ValueError("LLM returned an empty response")
        return response_format.model_validate_json(content)
