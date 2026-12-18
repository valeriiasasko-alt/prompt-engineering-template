// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GeneratedRecipe, SavedRecipeCreate } from '@/types/recipe'
import { RecipeCard } from './RecipeCard'

const recipe: GeneratedRecipe = {
  title: 'свіжий салат із капустою та огірком',
  diet_type: 'vegan',
  cooking_time: '15 хв',
  ingredients: ['огірок, помідор', 'капуста'],
  instructions: ['Промийте овочі.', 'Наріжте їх.', 'Заправте олією.'],
}

afterEach(() => cleanup())

describe('RecipeCard ingredient and title formatting', () => {
  it('capitalizes the title and renders comma-separated products as individual chips', () => {
    render(<RecipeCard recipe={recipe} onSave={vi.fn()} onTryAgain={vi.fn()} />)

    expect(
      screen.getByRole('heading', { name: 'Свіжий салат із капустою та огірком' }),
    ).toBeInTheDocument()
    expect(screen.getByText('огірок')).toBeInTheDocument()
    expect(screen.getByText('помідор')).toBeInTheDocument()
    expect(screen.getByText('капуста')).toBeInTheDocument()
  })

  it('saves each ingredient separately', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(savedRecipe: SavedRecipeCreate) => void>()
    render(<RecipeCard recipe={recipe} onSave={onSave} onTryAgain={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /Зберегти в кулінарну книгу/ }))

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        ingredients: ['огірок', 'помідор', 'капуста'],
      }),
    )
  })
})
