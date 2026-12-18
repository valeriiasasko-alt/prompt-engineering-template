from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_recipe_generation_service
from app.models.recipe import (
    RecipeGenerationRequest,
    RecipeGenerationResponse,
)
from app.services.recipe_generation_service import (
    InvalidGeneratedRecipesError,
    LLMGenerationError,
    RecipeGenerationService,
)
from app.utils.ingredient_policy import VeganIngredientConflictError
from app.utils.llm_client import LLMTimeoutError, LLMUnavailableError

router = APIRouter(prefix="/recipes", tags=["recipes"])


@router.post("/generate", response_model=RecipeGenerationResponse)
async def generate_recipes(
    payload: RecipeGenerationRequest,
    service: RecipeGenerationService = Depends(get_recipe_generation_service),
) -> RecipeGenerationResponse:
    """Generate 2-3 recipes based on user ingredients and preferences."""
    try:
        return await service.generate_recipes(payload)
    except VeganIngredientConflictError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )
    except LLMTimeoutError:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="AI-сервіс не відповів вчасно. Спробуйте ще раз.",
        )
    except LLMUnavailableError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Сервіс генерації тимчасово недоступний. Спробуйте ще раз.",
        )
    except InvalidGeneratedRecipesError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "Згенеровані рецепти не відповідають вибраним обмеженням. "
                "Повторіть спробу або змініть список продуктів."
            ),
        )
    except LLMGenerationError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Не вдалося отримати рецепти. Спробуйте ще раз.",
        )
