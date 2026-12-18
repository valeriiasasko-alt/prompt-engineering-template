from datetime import UTC, datetime
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator

from app.types.recipe import DietType


def _utc_now() -> datetime:
    return datetime.now(UTC)


class RecipeGenerationRequest(BaseModel):
    """Request model for recipe generation."""

    ingredients: str = Field(
        ..., min_length=3, max_length=500, description="List of available ingredients"
    )
    diet_type: DietType = Field(
        default=DietType.REGULAR, description="Diet type filter"
    )
    cooking_time: str | None = Field(
        default=None, max_length=50, description="Desired cooking time (optional)"
    )

    @field_validator("ingredients")
    @classmethod
    def strip_ingredients(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("ingredients must not be blank")
        return stripped


class GeneratedRecipe(BaseModel):
    """Generated recipe model."""

    title: str = Field(..., min_length=2, max_length=200)
    diet_type: DietType
    cooking_time: str = Field(..., min_length=1, max_length=50)
    ingredients: list[str] = Field(..., min_length=1)
    instructions: list[str] = Field(..., min_length=3, max_length=6)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped[0].upper() + stripped[1:]

    @field_validator("ingredients", "instructions")
    @classmethod
    def normalize_text_items(cls, value: list[str]) -> list[str]:
        normalized = [item.strip() for item in value]
        if any(not item for item in normalized):
            raise ValueError("list items must not be blank")
        return normalized


class RecipeGenerationResponse(BaseModel):
    """Response model for recipe generation."""

    recipes: list[GeneratedRecipe] = Field(..., min_length=2, max_length=3)


class SavedRecipeCreate(BaseModel):
    """Request model for saving a recipe."""

    title: str = Field(..., min_length=2, max_length=200)
    diet_type: DietType
    cooking_time: str = Field(..., max_length=50)
    ingredients: list[str] = Field(..., min_length=1)
    instructions: list[str] = Field(..., min_length=1)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped[0].upper() + stripped[1:]


class SavedRecipeResponse(SavedRecipeCreate):
    """Response model for saved recipe."""

    id: str
    saved_at: datetime

    @classmethod
    def from_db(cls, recipe: "SavedRecipeInDb") -> "SavedRecipeResponse":
        return cls(
            id=recipe.id,
            title=recipe.title,
            diet_type=recipe.diet_type,
            cooking_time=recipe.cooking_time,
            ingredients=recipe.ingredients,
            instructions=recipe.instructions,
            saved_at=recipe.saved_at,
        )


class SavedRecipeInDb(SavedRecipeResponse):
    """Internal database model for saved recipe."""

    id: str = Field(default_factory=lambda: str(uuid4()))
    saved_at: datetime = Field(default_factory=_utc_now)
