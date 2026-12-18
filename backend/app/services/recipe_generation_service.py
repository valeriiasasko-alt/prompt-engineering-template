from app.models.recipe import (
    GeneratedRecipe,
    RecipeGenerationRequest,
    RecipeGenerationResponse,
)
from app.services.prompt_service import PromptService
from app.types.recipe import DietType
from app.utils.ingredient_policy import (
    VeganIngredientConflictError,
    contains_animal_product,
    find_animal_ingredients,
    parse_ingredients,
)
from app.utils.llm_client import LLMClient, LLMTimeoutError, LLMUnavailableError


class RecipeGenerationError(Exception):
    """Base exception for recipe generation errors."""


class LLMGenerationError(RecipeGenerationError):
    """Exception raised when LLM generation fails."""


class InvalidGeneratedRecipesError(LLMGenerationError):
    """Raised when generated recipes violate response or diet requirements."""


class RecipeGenerationService:
    """Service for generating recipes using LLM."""

    def __init__(self, llm_client: LLMClient, prompt_service: PromptService):
        self.llm_client = llm_client
        self.prompt_service = prompt_service

    async def generate_recipes(
        self, request: RecipeGenerationRequest
    ) -> RecipeGenerationResponse:
        """Generate 2-3 recipes based on user request."""
        if DietType(request.diet_type) == DietType.VEGAN:
            conflicting_ingredients = find_animal_ingredients(
                parse_ingredients(request.ingredients)
            )
            if conflicting_ingredients:
                raise VeganIngredientConflictError(conflicting_ingredients)

        try:
            system_prompt = self.prompt_service.build_system_prompt()
            user_prompt = self.prompt_service.build_user_prompt(request)

            response = await self.llm_client.generate(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                response_format=RecipeGenerationResponse,
            )

            if not (2 <= len(response.recipes) <= 3):
                raise InvalidGeneratedRecipesError(
                    f"Expected 2-3 recipes, got {len(response.recipes)}"
                )

            expected_diet = DietType(request.diet_type)
            for recipe in response.recipes:
                if recipe.diet_type != expected_diet:
                    raise InvalidGeneratedRecipesError(
                        "The generated recipe does not match the selected diet type"
                    )
                if expected_diet == DietType.VEGAN and self._has_animal_ingredient(
                    recipe
                ):
                    raise InvalidGeneratedRecipesError(
                        "A generated vegan recipe contains a prohibited animal ingredient"
                    )

            return response

        except (
            RecipeGenerationError,
            LLMTimeoutError,
            LLMUnavailableError,
            VeganIngredientConflictError,
        ):
            raise
        except Exception as e:
            raise LLMGenerationError(f"Failed to generate recipes: {e}") from e

    def validate_recipe_for_diet(self, recipe: GeneratedRecipe, diet_type: str) -> bool:
        """Validate that a recipe matches the diet type."""
        try:
            expected_diet = DietType(diet_type)
        except ValueError:
            return False
        if recipe.diet_type != expected_diet:
            return False
        return expected_diet != DietType.VEGAN or not self._has_animal_ingredient(
            recipe
        )

    @staticmethod
    def _has_animal_ingredient(recipe: GeneratedRecipe) -> bool:
        """Reject common animal-derived ingredients in vegan ingredient lists."""
        recipe_text = [recipe.title, *recipe.ingredients, *recipe.instructions]
        return any(contains_animal_product(text) for text in recipe_text)
