from pathlib import Path
from threading import RLock

from app.models.recipe import SavedRecipeInDb
from app.utils.json_store import read_list_file, write_list_file

DATA_DIR = Path(__file__).parent.parent.parent / "data"
SAVED_RECIPES_FILE = DATA_DIR / "saved_recipes.json"


class SavedRecipeNotFoundError(Exception):
    """Exception raised when a saved recipe is not found."""


class SavedRecipeAlreadyExistsError(Exception):
    """Exception raised when a recipe title is already stored."""


class SavedRecipeRepository:
    """Repository for managing saved recipes in JSON file storage."""

    _write_lock = RLock()

    def __init__(self, file_path: Path = SAVED_RECIPES_FILE):
        self.file_path = file_path

    def get_all(self) -> list[SavedRecipeInDb]:
        """Get all saved recipes."""
        return read_list_file(self.file_path, SavedRecipeInDb)

    def get_by_id(self, recipe_id: str) -> SavedRecipeInDb:
        """Get a saved recipe by ID."""
        recipes = self.get_all()
        for recipe in recipes:
            if recipe.id == recipe_id:
                return recipe
        raise SavedRecipeNotFoundError(f"Recipe with id {recipe_id} not found")

    def add(self, recipe: SavedRecipeInDb) -> SavedRecipeInDb:
        """Add a new saved recipe."""
        with self._write_lock:
            recipes = self.get_all()
            title_key = self._normalize_title(recipe.title)
            if any(self._normalize_title(item.title) == title_key for item in recipes):
                raise SavedRecipeAlreadyExistsError(recipe.title)
            recipes.append(recipe)
            write_list_file(self.file_path, recipes)
        return recipe

    @staticmethod
    def _normalize_title(title: str) -> str:
        return " ".join(title.casefold().split())

    def delete(self, recipe_id: str) -> None:
        """Delete a saved recipe by ID."""
        with self._write_lock:
            recipes = self.get_all()
            original_length = len(recipes)
            recipes = [r for r in recipes if r.id != recipe_id]

            if len(recipes) == original_length:
                raise SavedRecipeNotFoundError(f"Recipe with id {recipe_id} not found")

            write_list_file(self.file_path, recipes)
