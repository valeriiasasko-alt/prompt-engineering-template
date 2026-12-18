from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_saved_recipe_service
from app.models.recipe import (
    SavedRecipeCreate,
    SavedRecipeResponse,
)
from app.repositories.saved_recipe_repository import (
    SavedRecipeAlreadyExistsError,
    SavedRecipeNotFoundError,
)
from app.services.saved_recipe_service import SavedRecipeService

router = APIRouter(prefix="/saved-recipes", tags=["saved-recipes"])


@router.get("", response_model=list[SavedRecipeResponse])
def list_saved_recipes(
    service: SavedRecipeService = Depends(get_saved_recipe_service),
) -> list[SavedRecipeResponse]:
    """Get all saved recipes."""
    return service.list_saved_recipes()


@router.get("/{recipe_id}", response_model=SavedRecipeResponse)
def get_saved_recipe(
    recipe_id: str,
    service: SavedRecipeService = Depends(get_saved_recipe_service),
) -> SavedRecipeResponse:
    """Get a saved recipe by ID."""
    try:
        return service.get_saved_recipe(recipe_id)
    except SavedRecipeNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found",
        )


@router.post(
    "", response_model=SavedRecipeResponse, status_code=status.HTTP_201_CREATED
)
def save_recipe(
    payload: SavedRecipeCreate,
    service: SavedRecipeService = Depends(get_saved_recipe_service),
) -> SavedRecipeResponse:
    """Save a recipe to the cookbook."""
    try:
        return service.save_recipe(payload)
    except SavedRecipeAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Рецепт із такою назвою вже є у кулінарній книзі.",
        )


@router.delete("/{recipe_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_recipe(
    recipe_id: str,
    service: SavedRecipeService = Depends(get_saved_recipe_service),
) -> None:
    """Delete a saved recipe by ID."""
    try:
        service.delete_saved_recipe(recipe_id)
    except SavedRecipeNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found",
        )
