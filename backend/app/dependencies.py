import os

from fastapi import Depends

from app.repositories.saved_recipe_repository import SavedRecipeRepository
from app.services.prompt_service import PromptService
from app.services.recipe_generation_service import RecipeGenerationService
from app.services.saved_recipe_service import SavedRecipeService
from app.utils.llm_client import (
    GeminiLLMClient,
    LLMClient,
    OpenAICompatibleLLMClient,
    StubLLMClient,
)
from app.utils.paths import get_data_dir


def get_saved_recipe_repository() -> SavedRecipeRepository:
    data_dir = get_data_dir()
    return SavedRecipeRepository(data_dir / "saved_recipes.json")


def get_saved_recipe_service(
    repository: SavedRecipeRepository = Depends(get_saved_recipe_repository),
) -> SavedRecipeService:
    return SavedRecipeService(repository=repository)


# SmartChef Recipe Generation dependencies
def get_prompt_service() -> PromptService:
    return PromptService()


def get_llm_client() -> LLMClient:
    provider = os.getenv("LLM_PROVIDER", "stub").strip().casefold()
    if provider == "stub":
        return StubLLMClient()
    if provider == "gemini":
        return GeminiLLMClient()
    if provider == "openai-compatible":
        return OpenAICompatibleLLMClient()
    raise ValueError(f"Unsupported LLM_PROVIDER: {provider}")


def get_recipe_generation_service(
    prompt_service: PromptService = Depends(get_prompt_service),
    llm_client: LLMClient = Depends(get_llm_client),
) -> RecipeGenerationService:
    return RecipeGenerationService(llm_client=llm_client, prompt_service=prompt_service)
