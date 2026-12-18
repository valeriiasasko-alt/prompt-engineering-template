import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type {
  RecipeGenerationRequest,
  RecipeGenerationResponse,
  SavedRecipe,
  SavedRecipeCreate,
} from '@/types/recipe'
import { API_BASE_URL } from '@/lib/config'

export const recipesApi = createApi({
  reducerPath: 'recipesApi',
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL, timeout: 35_000 }),
  tagTypes: ['SavedRecipe'],
  endpoints: (build) => ({
    generateRecipes: build.mutation<RecipeGenerationResponse, RecipeGenerationRequest>({
      query: (body) => ({
        url: '/recipes/generate',
        method: 'POST',
        body,
      }),
    }),
    getSavedRecipes: build.query<SavedRecipe[], void>({
      query: () => '/saved-recipes',
      providesTags: (recipes) => [
        { type: 'SavedRecipe', id: 'LIST' },
        ...(recipes ?? []).map(({ id }) => ({ type: 'SavedRecipe' as const, id })),
      ],
    }),
    getSavedRecipeById: build.query<SavedRecipe, string>({
      query: (id) => `/saved-recipes/${id}`,
      providesTags: (_recipe, _error, id) => [{ type: 'SavedRecipe', id }],
    }),
    saveRecipe: build.mutation<SavedRecipe, SavedRecipeCreate>({
      query: (body) => ({
        url: '/saved-recipes',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'SavedRecipe', id: 'LIST' }],
    }),
    deleteSavedRecipe: build.mutation<void, string>({
      query: (id) => ({
        url: `/saved-recipes/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'SavedRecipe', id: 'LIST' },
        { type: 'SavedRecipe', id },
      ],
    }),
  }),
})

export const {
  useGenerateRecipesMutation,
  useGetSavedRecipesQuery,
  useGetSavedRecipeByIdQuery,
  useSaveRecipeMutation,
  useDeleteSavedRecipeMutation,
} = recipesApi
