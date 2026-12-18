const plantBasedMilkPattern =
  /(?<![\p{L}\p{N}_])(?:соєв|соев|soy|мигдалев|almond|вівсян|овсян|oat|кокосов|coconut|рослинн|plant(?:[- ]based)?)[\p{L}\p{N}_]*\s+(?:молок[\p{L}\p{N}_]*|milk)(?![\p{L}\p{N}_])/giu

const plantBasedButterPattern =
  /(?<![\p{L}\p{N}_])(?:(?:арахісов|арахисов|peanut|кокосов|coconut|рослинн|plant(?:[- ]based)?)[\p{L}\p{N}_]*\s+масл[\p{L}\p{N}_]*|масл[\p{L}\p{N}_]*\s+(?:арахісов|арахисов|кокосов|рослинн)[\p{L}\p{N}_]*|(?:peanut|coconut|plant[- ]based)\s+butter)(?![\p{L}\p{N}_])/giu

const animalProductPattern =
  /(?<![\p{L}\p{N}_])(?:м['’]?яс[\p{L}\p{N}_]*|свин[\p{L}\p{N}_]*|ялович[\p{L}\p{N}_]*|теля[\p{L}\p{N}_]*|баранин[\p{L}\p{N}_]*|баран[\p{L}\p{N}_]*|ягнят[\p{L}\p{N}_]*|індик[\p{L}\p{N}_]*|индейк[\p{L}\p{N}_]*|кур(?:к|яч|ят)[\p{L}\p{N}_]*|кач(?:к|ин)[\p{L}\p{N}_]*|гус[\p{L}\p{N}_]*|кролик[\p{L}\p{N}_]*|beef|pork|chicken|turkey|duck|lamb|meat|риб[\p{L}\p{N}_]*|лосос[\p{L}\p{N}_]*|тунц[\p{L}\p{N}_]*|скумбр[\p{L}\p{N}_]*|оселед[\p{L}\p{N}_]*|тріск[\p{L}\p{N}_]*|анчоус[\p{L}\p{N}_]*|кревет[\p{L}\p{N}_]*|кальмар[\p{L}\p{N}_]*|міді[\p{L}\p{N}_]*|устриц[\p{L}\p{N}_]*|морепродукт[\p{L}\p{N}_]*|ікра|ікр[\p{L}\p{N}_]*|fish|salmon|tuna|shrimp|prawn|squid|seafood|яйц[\p{L}\p{N}_]*|яєч[\p{L}\p{N}_]*|меланж[\p{L}\p{N}_]*|egg[\p{L}\p{N}_]*|молок[\p{L}\p{N}_]*|вершк[\p{L}\p{N}_]*|сметан[\p{L}\p{N}_]*|йогурт[\p{L}\p{N}_]*|кефір[\p{L}\p{N}_]*|ряжанк[\p{L}\p{N}_]*|сироватк[\p{L}\p{N}_]*|казеїн[\p{L}\p{N}_]*|лактоз[\p{L}\p{N}_]*|dairy|milk|cream|yogurt|yoghurt|cheese|casein|whey|сир(?!оп)[\p{L}\p{N}_]*|масл(?:о|а|у|ом|і|ами)|гхі|butter|мед(?:у|ом|ов[\p{L}\p{N}_]*)?|honey|желатин[\p{L}\p{N}_]*|gelatin[\p{L}\p{N}_]*|gelatine[\p{L}\p{N}_]*|сал(?:о|а|ом|у|і)|бекон[\p{L}\p{N}_]*|ковбас[\p{L}\p{N}_]*|шинка[\p{L}\p{N}_]*|бульйон[\p{L}\p{N}_]*|колаген[\p{L}\p{N}_]*|тваринн[\p{L}\p{N}_]*|lard|bacon|sausage|ham|broth|collagen|animal\s+fat)(?![\p{L}\p{N}_])/iu

function splitIngredients(rawIngredients: string): string[] {
  const normalized = rawIngredients.replace(/[;\n]/g, ',')
  const parts = normalized.includes(',') ? normalized.split(',') : [normalized]
  return parts.map((part) => part.trim()).filter(Boolean)
}

function containsAnimalProduct(text: string): boolean {
  const normalized = text
    .toLocaleLowerCase()
    .replace(plantBasedMilkPattern, ' ')
    .replace(plantBasedButterPattern, ' ')
  return animalProductPattern.test(normalized)
}

export function findAnimalIngredients(rawIngredients: string): string[] {
  return splitIngredients(rawIngredients).filter(containsAnimalProduct)
}

export function getVeganIngredientError(ingredients: string): string | null {
  const conflicts = findAnimalIngredients(ingredients)
  if (conflicts.length === 0) return null

  return `Обрані продукти (${conflicts.join(', ')}) не відповідають веганському режиму. Будь ласка, змініть продукти або зніміть веганський фільтр.`
}
