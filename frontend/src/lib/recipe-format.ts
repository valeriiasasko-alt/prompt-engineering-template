export function splitRecipeIngredients(ingredients: string[]): string[] {
  return ingredients.flatMap((ingredient) =>
    ingredient
      .replace(/(?<=\p{L}),\s*/gu, '\n')
      .split(/[;\n]+/u)
      .map((item) => item.replace(/^\s*[•*-]\s*/u, '').trim())
      .filter(Boolean),
  )
}

export function capitalizeRecipeTitle(title: string): string {
  return title
    .trim()
    .replace(
      /^([^\p{L}]*)(\p{L})/u,
      (_match, prefix: string, letter: string) => `${prefix}${letter.toLocaleUpperCase('uk-UA')}`,
    )
}
