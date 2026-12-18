from enum import Enum


class DietType(str, Enum):
    """Diet type filter for recipes."""

    REGULAR = "regular"
    VEGAN = "vegan"
