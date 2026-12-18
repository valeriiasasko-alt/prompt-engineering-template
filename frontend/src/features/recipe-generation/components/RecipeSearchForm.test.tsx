// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { configureStore } from '@reduxjs/toolkit'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import appReducer from '@/store/slices/appSlice'
import { RecipeSearchForm } from './RecipeSearchForm'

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

afterEach(() => cleanup())

function renderForm(onGenerate = vi.fn()) {
  const store = configureStore({ reducer: { app: appReducer } })
  render(
    <Provider store={store}>
      <RecipeSearchForm onGenerate={onGenerate} />
    </Provider>,
  )
  return onGenerate
}

describe('RecipeSearchForm', () => {
  it('submits normalized ingredients and selected preferences', async () => {
    const user = userEvent.setup()
    const onGenerate = renderForm()

    await user.type(screen.getByRole('textbox', { name: 'Що є у вас?' }), '  квасоля, шпинат  ')
    await user.click(screen.getByRole('radio', { name: /Веганське/ }))
    await user.type(screen.getByRole('textbox', { name: /Час приготування/ }), 'до 25 хв')
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))

    expect(onGenerate).toHaveBeenCalledWith({
      ingredients: 'квасоля, шпинат',
      diet_type: 'vegan',
      cooking_time: 'до 25 хв',
    })
  })

  it('rejects blank ingredients before calling the API', async () => {
    const user = userEvent.setup()
    const onGenerate = renderForm()

    const ingredients = screen.getByRole('textbox', { name: /Що є у вас/ })
    const submit = screen.getByRole('button', { name: /Згенерувати рецепти/ })
    await user.type(ingredients, '   ')

    expect(submit).toBeDisabled()
    expect(onGenerate).not.toHaveBeenCalled()
  })

  it('rejects animal products locally when vegan mode is selected', async () => {
    const user = userEvent.setup()
    const onGenerate = renderForm()

    await user.type(
      screen.getByRole('textbox', { name: 'Що є у вас?' }),
      'куряче філе; яйця\nкреветки, мед, желатин',
    )
    await user.click(screen.getByRole('radio', { name: /Веганське/ }))
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Обрані продукти (куряче філе, яйця, креветки, мед, желатин)',
    )
    expect(screen.getByRole('textbox', { name: 'Що є у вас?' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(onGenerate).not.toHaveBeenCalled()
  })

  it('allows plant-based milk, plant butter, and syrup in vegan mode', async () => {
    const user = userEvent.setup()
    const onGenerate = renderForm()

    await user.type(
      screen.getByRole('textbox', { name: 'Що є у вас?' }),
      'вівсяне молоко, арахісове масло, сироп',
    )
    await user.click(screen.getByRole('radio', { name: /Веганське/ }))
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))

    expect(onGenerate).toHaveBeenCalledWith({
      ingredients: 'вівсяне молоко, арахісове масло, сироп',
      diet_type: 'vegan',
      cooking_time: undefined,
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('recognizes a single multiword plant-based ingredient', async () => {
    const user = userEvent.setup()
    const onGenerate = renderForm()

    await user.type(screen.getByRole('textbox', { name: 'Що є у вас?' }), 'вівсяне молоко')
    await user.click(screen.getByRole('radio', { name: /Веганське/ }))
    await user.click(screen.getByRole('button', { name: /Згенерувати рецепти/ }))

    expect(onGenerate).toHaveBeenCalledWith({
      ingredients: 'вівсяне молоко',
      diet_type: 'vegan',
      cooking_time: undefined,
    })
  })
})
