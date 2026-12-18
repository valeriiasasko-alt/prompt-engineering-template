from app.models.recipe import (
    SavedRecipeCreate,
    SavedRecipeInDb,
    SavedRecipeResponse,
)
from app.repositories.saved_recipe_repository import (
    SavedRecipeRepository,
)


class SavedRecipeService:
    """Service for managing saved recipes."""

    def __init__(self, repository: SavedRecipeRepository):
        self.repository = repository

    def list_saved_recipes(self) -> list[SavedRecipeResponse]:
        """Get all saved recipes."""
        recipes = self.repository.get_all()
        return [SavedRecipeResponse.from_db(recipe) for recipe in recipes]

    def get_saved_recipe(self, recipe_id: str) -> SavedRecipeResponse:
        """Get a saved recipe by ID."""
        recipe = self.repository.get_by_id(recipe_id)
        return SavedRecipeResponse.from_db(recipe)

    def save_recipe(self, recipe: SavedRecipeCreate) -> SavedRecipeResponse:
        """Save a recipe to the cookbook."""
        db_recipe = SavedRecipeInDb(
            title=recipe.title,
            diet_type=recipe.diet_type,
            cooking_time=recipe.cooking_time,
            ingredients=recipe.ingredients,
            instructions=recipe.instructions,
        )
        self.repository.add(db_recipe)
        return SavedRecipeResponse.from_db(db_recipe)

    def delete_saved_recipe(self, recipe_id: str) -> None:
        """Delete a saved recipe by ID."""
        self.repository.delete(recipe_id)
