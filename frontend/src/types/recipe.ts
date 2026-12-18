export type DietType = 'regular' | 'vegan'

export interface GeneratedRecipe {
  title: string
  diet_type: DietType
  cooking_time: string
  ingredients: string[]
  instructions: string[]
}

export interface RecipeGenerationRequest {
  ingredients: string
  diet_type: DietType
  cooking_time?: string
}

export interface RecipeGenerationResponse {
  recipes: GeneratedRecipe[]
}

export interface SavedRecipe extends Omit<GeneratedRecipe, 'diet_type'> {
  id: string
  saved_at: string
  diet_type: DietType
}

export interface SavedRecipeCreate {
  title: string
  diet_type: DietType
  cooking_time: string
  ingredients: string[]
  instructions: string[]
}
