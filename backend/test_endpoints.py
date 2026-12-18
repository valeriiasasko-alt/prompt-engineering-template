import asyncio
import json

import pytest
from fastapi.testclient import TestClient

from app.dependencies import get_recipe_generation_service, get_saved_recipe_service
from app.main import app
from app.models.recipe import (
    GeneratedRecipe,
    RecipeGenerationRequest,
    RecipeGenerationResponse,
    SavedRecipeInDb,
)
from app.repositories.saved_recipe_repository import SavedRecipeRepository
from app.services.prompt_service import PromptService
from app.services.recipe_generation_service import (
    LLMGenerationError,
    RecipeGenerationService,
)
from app.services.saved_recipe_service import SavedRecipeService
from app.types.recipe import DietType
from app.utils.ingredient_policy import (
    VeganIngredientConflictError,
    find_animal_ingredients,
    parse_ingredients,
)
from app.utils.llm_client import LLMTimeoutError, LLMUnavailableError
from app.utils.llm_client import StubLLMClient as LocalStubLLMClient


class StubLLMClient:
    def __init__(self, payload: dict):
        self.payload = payload

    async def generate(self, system_prompt, user_prompt, response_format):
        assert "україн" in system_prompt.lower()
        return response_format.model_validate(self.payload)


def recipe_payload(diet_type: str = "vegan", ingredient: str = "квасоля") -> dict:
    return {
        "title": "Рагу з квасолею",
        "diet_type": diet_type,
        "cooking_time": "25 хв",
        "ingredients": [ingredient, "сіль"],
        "instructions": [
            "Підготуйте продукти.",
            "Тушкуйте до готовності.",
            "Подавайте гарячим.",
        ],
    }


def test_health_endpoint():
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_recipe_generation_returns_503_when_provider_is_unavailable():
    class UnavailableLLMClient:
        async def generate(self, system_prompt, user_prompt, response_format):
            raise LLMUnavailableError("Gemini is temporarily unavailable")

    service = RecipeGenerationService(UnavailableLLMClient(), PromptService())
    app.dependency_overrides[get_recipe_generation_service] = lambda: service
    try:
        response = TestClient(app).post(
            "/api/recipes/generate",
            json={"ingredients": "квасоля, шпинат", "diet_type": "vegan"},
        )
    finally:
        app.dependency_overrides.pop(get_recipe_generation_service, None)

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Сервіс генерації тимчасово недоступний. Спробуйте ще раз."
    )


def test_recipe_generation_returns_504_when_provider_times_out():
    class TimeoutLLMClient:
        async def generate(self, system_prompt, user_prompt, response_format):
            raise LLMTimeoutError("Gemini timed out")

    service = RecipeGenerationService(TimeoutLLMClient(), PromptService())
    app.dependency_overrides[get_recipe_generation_service] = lambda: service
    try:
        response = TestClient(app).post(
            "/api/recipes/generate",
            json={"ingredients": "квасоля, шпинат", "diet_type": "vegan"},
        )
    finally:
        app.dependency_overrides.pop(get_recipe_generation_service, None)

    assert response.status_code == 504
    assert response.json()["detail"] == (
        "AI-сервіс не відповів вчасно. Спробуйте ще раз."
    )


def test_recipe_generation_does_not_expose_unsafe_model_output_details():
    payload = {
        "recipes": [
            recipe_payload(ingredient="куряче філе"),
            recipe_payload(),
        ]
    }
    service = RecipeGenerationService(StubLLMClient(payload), PromptService())
    app.dependency_overrides[get_recipe_generation_service] = lambda: service
    try:
        response = TestClient(app).post(
            "/api/recipes/generate",
            json={"ingredients": "квасоля, шпинат", "diet_type": "vegan"},
        )
    finally:
        app.dependency_overrides.pop(get_recipe_generation_service, None)

    assert response.status_code == 502
    assert response.json()["detail"] == (
        "Згенеровані рецепти не відповідають вибраним обмеженням. "
        "Повторіть спробу або змініть список продуктів."
    )
    assert "prohibited animal ingredient" not in response.json()["detail"]


def test_gemini_client_classifies_server_errors_as_unavailable(monkeypatch):
    from google.genai import errors as genai_errors

    from app.utils.llm_client import GeminiLLMClient

    class FakeModels:
        async def generate_content(self, **kwargs):
            raise genai_errors.ServerError(503, {"error": "temporarily unavailable"})

    class FakeAsyncClient:
        models = FakeModels()

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return None

    class FakeClient:
        aio = FakeAsyncClient()

        def __init__(self, *, api_key):
            assert api_key == "test-key"

    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setattr("app.utils.llm_client.genai.Client", FakeClient)

    with pytest.raises(LLMUnavailableError):
        asyncio.run(
            GeminiLLMClient().generate(
                "Правила",
                "Створи рецепти",
                RecipeGenerationResponse,
            )
        )


def test_recipe_generation_http_uses_stub_without_api_key(monkeypatch):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.setenv("LLM_PROVIDER", "stub")
    payload = {
        "ingredients": "квасоля, вівсяне молоко, шпинат",
        "diet_type": "vegan",
        "cooking_time": "до 30 хв",
    }

    response = TestClient(app).post("/api/recipes/generate", json=payload)

    assert response.status_code == 200
    recipes = response.json()["recipes"]
    assert len(recipes) == 2
    assert all(recipe["diet_type"] == "vegan" for recipe in recipes)
    assert any(
        "вівсяне молоко" in ingredient.casefold()
        for recipe in recipes
        for ingredient in recipe["ingredients"]
    )


def test_vegan_api_rejects_animal_products_before_generation():
    response = TestClient(app).post(
        "/api/recipes/generate",
        json={"ingredients": "курка, яйця, огірок", "diet_type": "vegan"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Обрані продукти (курка, яйця) не відповідають веганському режиму. "
        "Будь ласка, змініть продукти або зніміть веганський фільтр."
    )


def test_vegan_api_rejects_conflicts_without_calling_llm():
    class UnexpectedLLMClient:
        async def generate(self, system_prompt, user_prompt, response_format):
            raise AssertionError("LLM must not be called for incompatible ingredients")

    service = RecipeGenerationService(UnexpectedLLMClient(), PromptService())
    app.dependency_overrides[get_recipe_generation_service] = lambda: service
    try:
        response = TestClient(app).post(
            "/api/recipes/generate",
            json={"ingredients": "риба, молоко", "diet_type": "vegan"},
        )
    finally:
        app.dependency_overrides.pop(get_recipe_generation_service, None)

    assert response.status_code == 400
    assert "риба, молоко" in response.json()["detail"]


def test_gemini_client_uses_structured_output(monkeypatch):
    from app.utils.llm_client import GeminiLLMClient

    captured: dict = {}

    class FakeModels:
        async def generate_content(self, **kwargs):
            captured.update(kwargs)

            class Response:
                text = RecipeGenerationResponse(
                    recipes=[
                        GeneratedRecipe(**recipe_payload()),
                        GeneratedRecipe(**recipe_payload()),
                    ]
                ).model_dump_json()

            return Response()

    class FakeAsyncClient:
        models = FakeModels()

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return None

    class FakeClient:
        aio = FakeAsyncClient()

        def __init__(self, *, api_key):
            assert api_key == "test-key"

    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    monkeypatch.setattr("app.utils.llm_client.genai.Client", FakeClient)

    result = asyncio.run(
        GeminiLLMClient().generate(
            "Системні правила українською",
            "Створи рецепти",
            RecipeGenerationResponse,
        )
    )

    assert len(result.recipes) == 2
    assert captured["model"] == "gemini-3.5-flash-lite"
    assert captured["contents"] == "Створи рецепти"
    assert captured["config"].response_mime_type == "application/json"
    assert captured["config"].system_instruction == "Системні правила українською"
    assert captured["config"].response_schema is RecipeGenerationResponse


def test_gemini_client_requires_a_real_api_key(monkeypatch):
    from app.utils.llm_client import GeminiLLMClient, LLMConfigurationError

    monkeypatch.setenv("GEMINI_API_KEY", "ВАШ_КЛЮЧ_СЮДИ")

    with pytest.raises(LLMConfigurationError, match="GEMINI_API_KEY"):
        asyncio.run(
            GeminiLLMClient().generate(
                "Правила",
                "Продукти",
                RecipeGenerationResponse,
            )
        )


@pytest.mark.parametrize(
    ("ingredients", "expected"),
    [
        ("куряче філе, яйця, креветки", ["куряче філе", "яйця", "креветки"]),
        ("мед; желатин\nсвиняче сало", ["мед", "желатин", "свиняче сало"]),
        ("oat milk, peanut butter, сироп", []),
        ("вівсяне молоко, арахісове масло, сироп", []),
        ("вівсяне молоко яйця", ["яйця"]),
    ],
)
def test_vegan_ingredient_policy_covers_animal_products_and_plant_alternatives(
    ingredients: str, expected: list[str]
):
    assert find_animal_ingredients(parse_ingredients(ingredients)) == expected


def test_stub_direct_call_rejects_animal_products_in_vegan_mode():
    request = RecipeGenerationRequest(
        ingredients="курка, яйця", diet_type=DietType.VEGAN
    )
    prompt_service = PromptService()

    with pytest.raises(VeganIngredientConflictError) as error:
        asyncio.run(
            LocalStubLLMClient().generate(
                prompt_service.build_system_prompt(),
                prompt_service.build_user_prompt(request),
                RecipeGenerationResponse,
            )
        )

    assert error.value.ingredients == ["курка", "яйця"]


def test_recipe_generation_timeout_returns_504():
    class TimeoutLLMClient:
        async def generate(self, system_prompt, user_prompt, response_format):
            raise LLMTimeoutError("provider timed out")

    service = RecipeGenerationService(TimeoutLLMClient(), PromptService())
    app.dependency_overrides[get_recipe_generation_service] = lambda: service
    try:
        response = TestClient(app).post(
            "/api/recipes/generate",
            json={"ingredients": "квасоля, цибуля", "diet_type": "vegan"},
        )
    finally:
        app.dependency_overrides.pop(get_recipe_generation_service, None)

    assert response.status_code == 504
    assert "не відповів вчасно" in response.json()["detail"]


def test_saved_recipe_http_crud(tmp_path):
    repository = SavedRecipeRepository(tmp_path / "saved.json")
    service = SavedRecipeService(repository)
    app.dependency_overrides[get_saved_recipe_service] = lambda: service

    try:
        with TestClient(app) as client:
            created = client.post("/api/saved-recipes", json=recipe_payload("regular"))
            assert created.status_code == 201
            recipe_id = created.json()["id"]

            duplicate = client.post(
                "/api/saved-recipes",
                json={**recipe_payload("regular"), "title": "  рагу З квасолею  "},
            )
            assert duplicate.status_code == 409

            listed = client.get("/api/saved-recipes")
            assert listed.status_code == 200
            assert len(listed.json()) == 1
            assert client.get(f"/api/saved-recipes/{recipe_id}").status_code == 200

            deleted = client.delete(f"/api/saved-recipes/{recipe_id}")
            assert deleted.status_code == 204
            assert client.get(f"/api/saved-recipes/{recipe_id}").status_code == 404
    finally:
        app.dependency_overrides.pop(get_saved_recipe_service, None)


def test_generation_accepts_two_matching_vegan_recipes():
    payload = {"recipes": [recipe_payload(), recipe_payload()]}
    service = RecipeGenerationService(StubLLMClient(payload), PromptService())
    request = RecipeGenerationRequest(
        ingredients="квасоля, цибуля", diet_type=DietType.VEGAN
    )

    result = asyncio.run(service.generate_recipes(request))

    assert len(result.recipes) == 2
    assert all(recipe.diet_type == DietType.VEGAN for recipe in result.recipes)


def test_stub_generates_fresh_salad_with_distinct_steps_and_ingredients():
    result = generate_with_local_stub("капуста, огірок, помідор", DietType.VEGAN)

    assert {recipe.title for recipe in result.recipes} == {
        "Свіжий вітамінний салат",
        "Овочеве асорті з заправкою",
    }
    assert result.recipes[0].ingredients == ["Капуста", "Огірок", "Помідор"]
    assert result.recipes[0].instructions != result.recipes[1].instructions


def test_stub_splits_space_separated_products_and_classifies_meal():
    result = generate_with_local_stub("гречка огірок курка кетчуп", DietType.REGULAR)

    assert result.recipes[0].ingredients == ["Гречка", "Огірок", "Курка", "Кетчуп"]
    assert {recipe.title for recipe in result.recipes} == {
        "Запечена курка з гарніром",
        "Соковита пательня з курятиною та соусом",
    }
    assert all("огірок" not in recipe.title.casefold() for recipe in result.recipes)
    assert all("кетчуп" not in recipe.title.casefold() for recipe in result.recipes)
    assert any(
        "крупу" in step for recipe in result.recipes for step in recipe.instructions
    )


def test_stub_preserves_multiword_comma_separated_products():
    result = generate_with_local_stub("куряче філе, гречка, кетчуп", DietType.REGULAR)

    assert result.recipes[0].ingredients == ["Куряче філе", "Гречка", "Кетчуп"]
    assert all("кетчуп" not in recipe.title.casefold() for recipe in result.recipes)


def test_stub_uses_general_titles_for_unclassified_products():
    result = generate_with_local_stub("тофу", DietType.VEGAN)

    assert len(result.recipes) == 2
    assert all(
        recipe.title
        in {"Домашня запіканка", "Авторська страва від шефа", "Тепле овочеве рагу"}
        for recipe in result.recipes
    )
    assert result.recipes[0].ingredients == ["Тофу"]


def test_stub_removes_meat_from_vegan_ingredient_list():
    with pytest.raises(VeganIngredientConflictError, match="курка") as error:
        generate_with_local_stub("курка, огірок, помідор", DietType.VEGAN)

    assert error.value.ingredients == ["курка"]


def generate_with_local_stub(
    ingredients: str, diet_type: DietType
) -> RecipeGenerationResponse:
    client = LocalStubLLMClient()
    request = RecipeGenerationRequest(ingredients=ingredients, diet_type=diet_type)
    prompt_service = PromptService()
    return asyncio.run(
        client.generate(
            prompt_service.build_system_prompt(),
            prompt_service.build_user_prompt(request),
            RecipeGenerationResponse,
        )
    )


def test_generation_rejects_animal_ingredient_in_vegan_recipe():
    payload = {"recipes": [recipe_payload(ingredient="куряче філе"), recipe_payload()]}
    service = RecipeGenerationService(StubLLMClient(payload), PromptService())
    request = RecipeGenerationRequest(ingredients="квасоля", diet_type=DietType.VEGAN)

    with pytest.raises(LLMGenerationError, match="prohibited animal ingredient"):
        asyncio.run(service.generate_recipes(request))


def test_generation_rejects_animal_product_in_vegan_instructions():
    animal_recipe = recipe_payload()
    animal_recipe["instructions"][1] = (
        "Додайте курячий бульйон і тушкуйте до готовності."
    )
    payload = {"recipes": [animal_recipe, recipe_payload()]}
    service = RecipeGenerationService(StubLLMClient(payload), PromptService())
    request = RecipeGenerationRequest(ingredients="квасоля", diet_type=DietType.VEGAN)

    with pytest.raises(LLMGenerationError, match="prohibited animal ingredient"):
        asyncio.run(service.generate_recipes(request))


def test_generation_rejects_wrong_recipe_count():
    service = RecipeGenerationService(
        StubLLMClient({"recipes": [recipe_payload()]}), PromptService()
    )
    request = RecipeGenerationRequest(ingredients="квасоля", diet_type=DietType.VEGAN)

    with pytest.raises(LLMGenerationError):
        asyncio.run(service.generate_recipes(request))


def test_saved_recipe_repository_crud(tmp_path):
    repository = SavedRecipeRepository(tmp_path / "saved.json")
    recipe = SavedRecipeInDb(**recipe_payload("regular"))

    repository.add(recipe)
    assert repository.get_by_id(recipe.id).title == recipe.title
    assert len(repository.get_all()) == 1

    repository.delete(recipe.id)
    assert repository.get_all() == []
    assert not list(tmp_path.glob("*.tmp"))


def test_saved_recipe_repository_persists_json_atomically(tmp_path):
    file_path = tmp_path / "saved.json"
    repository = SavedRecipeRepository(file_path)
    recipe = SavedRecipeInDb(**recipe_payload("regular"))

    repository.add(recipe)

    stored = json.loads(file_path.read_text(encoding="utf-8"))
    assert stored[0]["id"] == recipe.id
    assert SavedRecipeRepository(file_path).get_by_id(recipe.id).title == recipe.title
    assert not list(tmp_path.glob("*.tmp"))


def test_blank_ingredients_are_rejected():
    with pytest.raises(ValueError):
        RecipeGenerationRequest(ingredients="   ")


def test_instructions_require_three_or_more_steps():
    payload = recipe_payload()
    payload["instructions"] = ["Зробіть страву."]
    with pytest.raises(ValueError):
        GeneratedRecipe.model_validate(payload)
