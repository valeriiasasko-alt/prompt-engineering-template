import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { GeneratedRecipe, DietType, SavedRecipeCreate } from '@/types/recipe'
import { BookmarkPlus, Check, Clock3, ListOrdered, RefreshCw, ShoppingBasket } from 'lucide-react'
import { capitalizeRecipeTitle, splitRecipeIngredients } from '@/lib/recipe-format'

interface RecipeCardProps {
  recipe: GeneratedRecipe
  onSave: (recipe: SavedRecipeCreate) => void
  isSaved?: boolean
  isSaving?: boolean
  onTryAgain: () => void
}

export function RecipeCard({
  recipe,
  onSave,
  isSaved,
  isSaving = false,
  onTryAgain,
}: RecipeCardProps) {
  const ingredients = splitRecipeIngredients(recipe.ingredients)

  const handleSave = () => {
    onSave({
      title: recipe.title,
      diet_type: recipe.diet_type,
      cooking_time: recipe.cooking_time,
      ingredients,
      instructions: recipe.instructions,
    })
  }

  const getDietBadgeVariant = (dietType: DietType) => {
    return dietType === 'vegan' ? 'default' : 'secondary'
  }

  return (
    <Card className="recipe-card flex flex-col overflow-hidden">
      <div className="recipe-card-topline" />
      <CardHeader className="gap-3 pb-4">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="recipe-title">{capitalizeRecipeTitle(recipe.title)}</CardTitle>
          <Badge variant={getDietBadgeVariant(recipe.diet_type)} className="shrink-0 px-3 py-1">
            {recipe.diet_type === 'vegan' ? 'Веганське' : 'Звичайне'}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Clock3 size={14} className="text-primary" /> {recipe.cooking_time}
        </div>
      </CardHeader>
      <CardContent className="recipe-content pt-0">
        <section className="recipe-section">
          <h4 className="recipe-section-title">
            <ShoppingBasket size={16} className="text-primary" /> Що знадобиться
          </h4>
          <ul className="recipe-ingredients">
            {ingredients.map((ingredient, index) => (
              <li className="ingredient-chip" key={`${ingredient}-${index}`}>
                {ingredient}
              </li>
            ))}
          </ul>
        </section>

        <section className="recipe-section">
          <h4 className="recipe-section-title">
            <ListOrdered size={16} className="text-primary" /> Як готувати
          </h4>
          <ol className="recipe-instructions">
            {recipe.instructions.map((instruction, index) => (
              <li className="recipe-step" key={`${instruction}-${index}`}>
                <span className="recipe-step-number">{index + 1}</span>
                <span>{instruction}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-auto flex flex-col gap-2 border-t border-border/70 pt-4 sm:flex-row">
          <Button
            onClick={handleSave}
            variant={isSaved ? 'outline' : 'default'}
            className="min-h-11 flex-1 gap-2 whitespace-normal px-3 text-sm"
            disabled={isSaved || isSaving}
          >
            {isSaved ? <Check size={16} /> : <BookmarkPlus size={16} />}
            {isSaved ? 'Збережено' : isSaving ? 'Зберігаємо…' : 'Зберегти в кулінарну книгу'}
          </Button>
          <Button
            onClick={onTryAgain}
            variant="outline"
            className="min-h-11 flex-1 gap-2 px-3 text-sm"
          >
            <RefreshCw size={16} /> Спробувати ще раз
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
