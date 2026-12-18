// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { CookbookPage } from './CookbookPage'

const recipeApiMocks = vi.hoisted(() => ({
  getSavedRecipes: vi.fn(),
  deleteSavedRecipe: vi.fn(),
}))

vi.mock('@/store/api/recipesApi', () => ({
  useGetSavedRecipesQuery: recipeApiMocks.getSavedRecipes,
  useDeleteSavedRecipeMutation: recipeApiMocks.deleteSavedRecipe,
}))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const savedRecipe = {
  id: 'saved-recipe-1',
  title: 'Овочеве рагу',
  diet_type: 'vegan' as const,
  cooking_time: '25 хв',
  ingredients: ['Квасоля', 'Шпинат'],
  instructions: ['Промийте продукти.', 'Тушкуйте до готовності.'],
  saved_at: '2026-10-14T00:00:00Z',
}

function renderCookbook() {
  return render(
    <MemoryRouter>
      <CookbookPage />
    </MemoryRouter>,
  )
}

describe('CookbookPage', () => {
  it('shows ingredient count and opens the full recipe details', async () => {
    const user = userEvent.setup()
    recipeApiMocks.getSavedRecipes.mockReturnValue({
      data: [savedRecipe],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    recipeApiMocks.deleteSavedRecipe.mockReturnValue([vi.fn(), { isLoading: false }])

    renderCookbook()

    expect(screen.getByText('2 інгредієнти')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Відкрити рецепт' }))

    expect(screen.getByRole('dialog', { name: 'Овочеве рагу' })).toBeInTheDocument()
    expect(screen.getByText('Квасоля')).toBeInTheDocument()
    expect(screen.getByText('Тушкуйте до готовності.')).toBeInTheDocument()
  })
})
