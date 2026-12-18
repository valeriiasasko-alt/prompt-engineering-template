// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { configureStore } from '@reduxjs/toolkit'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import appReducer from '@/store/slices/appSlice'
import { RecipeGeneratorPage } from './RecipeGeneratorPage'

const apiMocks = vi.hoisted(() => ({
  generateRecipes: vi.fn(),
  generationState: { isError: false, error: undefined as unknown },
}))

vi.mock('@/store/api/recipesApi', () => ({
  useGenerateRecipesMutation: () => [apiMocks.generateRecipes, apiMocks.generationState],
  useGetSavedRecipesQuery: () => ({ data: [] }),
  useSaveRecipeMutation: () => [vi.fn(), { isLoading: false }],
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

beforeEach(() => {
  apiMocks.generationState.isError = true
  apiMocks.generationState.error = {
    status: 400,
    data: {
      detail:
        'Обрані продукти (курка, яйця) не відповідають веганському режиму. Будь ласка, змініть продукти або зніміть веганський фільтр.',
    },
  }
  apiMocks.generateRecipes.mockReturnValue({
    unwrap: vi.fn().mockRejectedValue(apiMocks.generationState.error),
  })
})

describe('RecipeGeneratorPage', () => {
  it('shows the vegan ingredient warning instead of recipe cards', async () => {
    const user = userEvent.setup()
    const store = configureStore({ reducer: { app: appReducer } })

    render(
      <Provider store={store}>
        <RecipeGeneratorPage />
      </Provider>,
    )

    await user.type(screen.getByRole('textbox', { name: /Що є у вас/ }), 'квасоля, шпинат')
    await user.click(screen.getByRole('radio', { name: /Веганське/ }))
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))

    expect(apiMocks.generateRecipes).toHaveBeenCalledWith({
      ingredients: 'квасоля, шпинат',
      diet_type: 'vegan',
      cooking_time: undefined,
    })
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Обрані продукти (курка, яйця)')
    })
    expect(screen.queryByText('Свіжі ідеї для вас')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /До форми/ })).toBeInTheDocument()
  })

  it('shows a timeout message and retries generation with the same request', async () => {
    const user = userEvent.setup()
    const providerError = {
      status: 504,
      data: { detail: 'Gemini returned an internal provider diagnostic' },
    }
    apiMocks.generationState.isError = true
    apiMocks.generationState.error = providerError
    apiMocks.generateRecipes.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(providerError),
    })
    const store = configureStore({ reducer: { app: appReducer } })

    render(
      <Provider store={store}>
        <RecipeGeneratorPage />
      </Provider>,
    )

    await user.type(screen.getByRole('textbox', { name: /Що є у вас/ }), 'квасоля, шпинат')
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))
    await screen.findByRole('button', { name: /Повторити спробу/ })

    expect(screen.getByRole('alert')).toHaveTextContent('Генерація триває довше, ніж очікувалося.')
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'Gemini returned an internal provider diagnostic',
    )

    await user.click(screen.getByRole('button', { name: /Повторити спробу/ }))

    expect(apiMocks.generateRecipes).toHaveBeenCalledTimes(2)
    expect(apiMocks.generateRecipes).toHaveBeenNthCalledWith(2, {
      ingredients: 'квасоля, шпинат',
      diet_type: 'regular',
      cooking_time: undefined,
    })
  })
})
