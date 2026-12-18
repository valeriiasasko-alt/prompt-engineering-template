import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { DietType } from '@/types/recipe'

interface RecipeSearchState {
  ingredients: string
  dietType: DietType
  cookingTime: string
}

interface AppState {
  recipeSearch: RecipeSearchState
  lastGeneratedRecipes: number
}

const initialState: AppState = {
  recipeSearch: {
    ingredients: '',
    dietType: 'regular',
    cookingTime: '',
  },
  lastGeneratedRecipes: 0,
}

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setIngredients(state, action: PayloadAction<string>) {
      state.recipeSearch.ingredients = action.payload
    },
    setDietType(state, action: PayloadAction<DietType>) {
      state.recipeSearch.dietType = action.payload
    },
    setCookingTime(state, action: PayloadAction<string>) {
      state.recipeSearch.cookingTime = action.payload
    },
    resetSearch(state) {
      state.recipeSearch.ingredients = ''
      state.recipeSearch.cookingTime = ''
    },
    incrementRecipesGenerated(state) {
      state.lastGeneratedRecipes += 1
    },
    clearLastGenerated(state) {
      state.lastGeneratedRecipes = 0
    },
  },
})

export const {
  setIngredients,
  setDietType,
  setCookingTime,
  resetSearch,
  incrementRecipesGenerated,
  clearLastGenerated,
} = appSlice.actions

export default appSlice.reducer
