import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useGetSavedRecipesQuery, useDeleteSavedRecipeMutation } from '@/store/api/recipesApi'
import type { SavedRecipe } from '@/types/recipe'
import { BookOpen, CalendarDays, ChefHat, Clock3, Eye, ShoppingBasket, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { capitalizeRecipeTitle, splitRecipeIngredients } from '@/lib/recipe-format'

interface RecipeDetailDialogProps {
  recipe: SavedRecipe | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function RecipeDetailDialog({ recipe, open, onOpenChange }: RecipeDetailDialogProps) {
  if (!recipe) return null
  const ingredients = splitRecipeIngredients(recipe.ingredients)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-2xl border-border bg-card p-0 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl leading-tight">
            {capitalizeRecipeTitle(recipe.title)}
          </DialogTitle>
          <div className="flex flex-wrap gap-2 pt-2">
            <Badge variant={recipe.diet_type === 'vegan' ? 'default' : 'secondary'}>
              {recipe.diet_type === 'vegan' ? 'Веганське' : 'Звичайне'}
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              {recipe.cooking_time}
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" />
              {new Date(recipe.saved_at).toLocaleDateString('uk-UA')}
            </Badge>
          </div>
        </DialogHeader>
        <div className="space-y-6 px-6 pb-6">
          <section className="recipe-section">
            <h4 className="recipe-section-title">
              <BookOpen size={16} className="text-primary" /> Інгредієнти
            </h4>
            <ul className="recipe-ingredients">
              {ingredients.map((ingredient, i) => (
                <li className="ingredient-chip" key={`${ingredient}-${i}`}>
                  {ingredient}
                </li>
              ))}
            </ul>
          </section>
          <section className="recipe-section">
            <h4 className="recipe-section-title">
              <ChefHat size={16} className="text-primary" /> Приготування
            </h4>
            <ol className="recipe-instructions">
              {recipe.instructions.map((instruction, i) => (
                <li className="recipe-step" key={`${instruction}-${i}`}>
                  <span className="recipe-step-number">{i + 1}</span>
                  <span>{instruction}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface DeleteConfirmDialogProps {
  recipeTitle: string
  open: boolean
  isDeleting: boolean
  onConfirm: () => void
  onCancel: () => void
}

function DeleteConfirmDialog({
  recipeTitle,
  open,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Видалити рецепт?</AlertDialogTitle>
          <AlertDialogDescription>
            Ви впевнені, що хочете видалити "{recipeTitle}" із кулінарної книги? Цю дію не можна
            буде скасувати.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Скасувати</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? 'Видаляємо…' : 'Так, видалити'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ingredientCountLabel(count: number): string {
  const lastTwoDigits = count % 100
  const lastDigit = count % 10
  const noun =
    lastTwoDigits >= 11 && lastTwoDigits <= 14
      ? 'інгредієнтів'
      : lastDigit === 1
        ? 'інгредієнт'
        : lastDigit >= 2 && lastDigit <= 4
          ? 'інгредієнти'
          : 'інгредієнтів'
  return `${count} ${noun}`
}

export function CookbookPage() {
  const { data: savedRecipes, isLoading, isError, refetch } = useGetSavedRecipesQuery()
  const [deleteRecipe, { isLoading: isDeleting }] = useDeleteSavedRecipeMutation()
  const [selectedRecipe, setSelectedRecipe] = useState<SavedRecipe | null>(null)
  const [recipeToDelete, setRecipeToDelete] = useState<SavedRecipe | null>(null)
  const [deleteError, setDeleteError] = useState(false)

  const handleDelete = async () => {
    if (!recipeToDelete) return
    try {
      await deleteRecipe(recipeToDelete.id).unwrap()
      setRecipeToDelete(null)
      setDeleteError(false)
    } catch (error) {
      console.error('Failed to delete recipe:', error)
      setDeleteError(true)
    }
  }

  if (isLoading) {
    return (
      <div className="page-wrap space-y-6" role="status" aria-live="polite">
        <div className="space-y-3">
          <div className="skeleton-shimmer h-4 w-36 rounded-full" />
          <div className="skeleton-shimmer h-10 w-72 rounded-lg" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div className="loading-card skeleton-shimmer h-52" key={item} />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="page-wrap space-y-4 text-center">
        <p className="text-destructive">Не вдалося завантажити кулінарну книгу.</p>
        <Button onClick={() => refetch()} variant="outline">
          Спробувати ще раз
        </Button>
      </div>
    )
  }

  const recipes = savedRecipes || []

  return (
    <div className="page-wrap space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="page-eyebrow">
            <BookOpen size={15} /> Ваші збережені ідеї
          </p>
          <h1 className="page-title mt-2 text-4xl">Моя кулінарна книга</h1>
          <p className="mt-3 text-muted-foreground">
            {recipes.length}{' '}
            {recipes.length === 1 ? 'рецепт' : recipes.length < 5 ? 'рецепти' : 'рецептів'} під
            рукою
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 sm:self-auto"
          to="/"
        >
          <ChefHat size={17} className="text-primary" /> До генератора
        </Link>
      </div>

      {recipes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/75 px-5 py-16 shadow-sm">
          <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-secondary text-primary">
            <BookOpen size={28} />
          </div>
          <div className="max-w-md space-y-4 text-center">
            <h2 className="font-serif text-2xl">У вас поки немає збережених рецептів</h2>
            <p className="mx-auto max-w-xs text-sm leading-6 text-muted-foreground">
              Знайдіть перші ідеї за допомогою генератора!
            </p>
            <Button asChild className="gap-2">
              <Link to="/">
                <ChefHat size={16} /> Перейти до генератора
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recipes.map((recipe) => (
            <Card className="cookbook-card overflow-hidden" key={recipe.id}>
              <div className="recipe-card-topline" />
              <CardHeader className="gap-3 pb-3">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="line-clamp-2 font-serif text-xl leading-tight">
                    {capitalizeRecipeTitle(recipe.title)}
                  </CardTitle>
                  <Badge
                    variant={recipe.diet_type === 'vegan' ? 'default' : 'secondary'}
                    className="shrink-0 text-xs"
                  >
                    {recipe.diet_type === 'vegan' ? 'Веган' : 'Звичайне'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5 text-primary" />
                      {recipe.cooking_time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-primary" />
                      {new Date(recipe.saved_at).toLocaleDateString('uk-UA')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBasket className="h-3.5 w-3.5 text-primary" />
                      {ingredientCountLabel(splitRecipeIngredients(recipe.ingredients).length)}
                    </span>
                  </div>
                  <div className="flex gap-2 border-t border-border/70 pt-3">
                    <Button
                      onClick={() => setSelectedRecipe(recipe)}
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-2"
                    >
                      <Eye size={15} /> Відкрити рецепт
                    </Button>
                    <Button
                      onClick={() => {
                        setDeleteError(false)
                        setRecipeToDelete(recipe)
                      }}
                      variant="ghost"
                      size="icon"
                      aria-label={`Видалити рецепт ${recipe.title}`}
                      title="Видалити рецепт"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RecipeDetailDialog
        recipe={selectedRecipe}
        open={!!selectedRecipe}
        onOpenChange={(open) => !open && setSelectedRecipe(null)}
      />

      <DeleteConfirmDialog
        recipeTitle={recipeToDelete?.title || ''}
        open={!!recipeToDelete}
        isDeleting={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setRecipeToDelete(null)}
      />
      {deleteError && (
        <p role="alert" className="text-center text-sm text-destructive">
          Не вдалося видалити рецепт. Спробуйте ще раз.
        </p>
      )}
      {isDeleting && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Видаляємо рецепт…
        </p>
      )}
    </div>
  )
}
