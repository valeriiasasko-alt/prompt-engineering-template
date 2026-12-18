import re

PLANT_BASED_MILK_PATTERN = re.compile(
    r"\b(?:соєв|соев|soy|мигдалев|almond|вівсян|овсян|oat|кокосов|coconut|"
    r"рослинн|plant(?:[- ]based)?)\w*\s+(?:молок\w*|milk)\b",
    re.IGNORECASE,
)
PLANT_BASED_BUTTER_PATTERN = re.compile(
    r"\b(?:(?:арахісов|арахисов|peanut|кокосов|coconut|рослинн|plant(?:[- ]based)?)"
    r"\w*\s+масл\w*|масл\w*\s+(?:арахісов|арахисов|кокосов|рослинн)\w*)|"
    r"\b(?:peanut|coconut|plant[- ]based)\s+butter\b",
    re.IGNORECASE,
)
ANIMAL_PRODUCT_PATTERN = re.compile(
    r"(?<!\w)(?:"
    r"м['’]?яс\w*|свин\w*|ялович\w*|теля\w*|баранин\w*|баран\w*|ягнят\w*|"
    r"індик\w*|индейк\w*|кур(?:к|яч|ят)\w*|кач(?:к|ин)\w*|гус\w*|кролик\w*|"
    r"beef|pork|chicken|turkey|duck|lamb|meat|"
    r"риб\w*|лосос\w*|тунц\w*|скумбр\w*|оселед\w*|тріск\w*|анчоус\w*|"
    r"кревет\w*|кальмар\w*|міді\w*|устриц\w*|морепродукт\w*|ікра|ікр\w*|"
    r"fish|salmon|tuna|shrimp|prawn|squid|seafood|"
    r"яйц\w*|яєч\w*|меланж\w*|egg\w*|"
    r"молок\w*|вершк\w*|сметан\w*|йогурт\w*|кефір\w*|ряжанк\w*|сироватк\w*|"
    r"казеїн\w*|лактоз\w*|dairy|milk|cream|yogurt|yoghurt|cheese|casein|whey|"
    r"сир(?!оп)\w*|"
    r"масл(?:о|а|у|ом|і|ами)\b|гхі\b|butter\b|"
    r"мед(?:у|ом|ов\w*)?\b|honey\b|"
    r"желатин\w*|gelatin\w*|gelatine\w*|"
    r"сал(?:о|а|ом|у|і)\b|бекон\w*|ковбас\w*|шинка\w*|бульйон\w*|"
    r"колаген\w*|тваринн\w*|"
    r"lard\b|bacon\b|sausage\b|ham\b|broth\b|collagen\b|animal\s+fat\b"
    r")(?!\w)",
    re.IGNORECASE,
)


class VeganIngredientConflictError(ValueError):
    """Raised when an ingredient list contains animal products in vegan mode."""

    def __init__(self, ingredients: list[str]) -> None:
        self.ingredients = ingredients
        ingredient_list = ", ".join(ingredients)
        super().__init__(
            f"Обрані продукти ({ingredient_list}) не відповідають веганському режиму. "
            "Будь ласка, змініть продукти або зніміть веганський фільтр."
        )


def parse_ingredients(raw_ingredients: str) -> list[str]:
    """Split comma/semicolon/newline-separated products, preserving multiword names."""
    normalized = raw_ingredients.replace(";", ",").replace("\n", ",")
    parts = normalized.split(",") if "," in normalized else normalized.split()
    return [" ".join(part.split()) for part in parts if part.strip()]


def find_animal_ingredients(ingredients: list[str]) -> list[str]:
    combined = " ".join(ingredients)
    if not contains_animal_product(combined):
        return []

    has_plant_milk = PLANT_BASED_MILK_PATTERN.search(combined) is not None
    has_plant_butter = PLANT_BASED_BUTTER_PATTERN.search(combined) is not None
    conflicts: list[str] = []
    for ingredient in ingredients:
        normalized = ingredient.casefold()
        if has_plant_milk and re.fullmatch(r"(?:молок\w*|milk)", normalized):
            continue
        if has_plant_butter and re.fullmatch(r"(?:масл\w*|butter)", normalized):
            continue
        if contains_animal_product(ingredient):
            conflicts.append(ingredient)
    return conflicts


def contains_animal_product(text: str) -> bool:
    normalized = PLANT_BASED_MILK_PATTERN.sub(" ", text.casefold())
    normalized = PLANT_BASED_BUTTER_PATTERN.sub(" ", normalized)
    return ANIMAL_PRODUCT_PATTERN.search(normalized) is not None
