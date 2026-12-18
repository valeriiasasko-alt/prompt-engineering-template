import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { GeneratedRecipe, SavedRecipeCreate } from '@/types/recipe'
import { RecipeCard } from './RecipeCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkles } from 'lucide-react'

interface RecipeResultsViewProps {
  recipes: GeneratedRecipe[]
  onSave: (recipe: SavedRecipeCreate) => void
  isSaving: boolean
  savedRecipeIds: Set<string>
  onTryAgain: () => void
}

export function RecipeResultsView({
  recipes,
  onSave,
  isSaving,
  savedRecipeIds,
  onTryAgain,
}: RecipeResultsViewProps) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {recipes.map((recipe) => (
        <RecipeCard
          key={recipe.title}
          recipe={recipe}
          onSave={onSave}
          isSaved={savedRecipeIds.has(recipe.title)}
          isSaving={isSaving}
          onTryAgain={onTryAgain}
        />
      ))}
    </div>
  )
}

export function RecipeLoadingState() {
  return (
    <section className="space-y-7" role="status" aria-live="polite">
      <div>
        <p className="page-eyebrow">
          <Sparkles size={15} /> На кухні чаклуємо
        </p>
        <h1 className="page-title mt-2 text-4xl">Шукаємо смачні поєднання</h1>
        <p className="mt-3 text-muted-foreground">Збираємо ваші продукти в нові ідеї.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2].map((i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </section>
  )
}

function CardSkeleton() {
  return (
    <Card className="loading-card">
      <div className="skeleton-shimmer h-1" />
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="skeleton-shimmer h-7 w-3/4" />
          <Skeleton className="skeleton-shimmer h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="skeleton-shimmer mt-3 h-4 w-24" />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Skeleton className="skeleton-shimmer h-4 w-1/3" />
          <div className="flex gap-2">
            <Skeleton className="skeleton-shimmer h-7 w-20 rounded-lg" />
            <Skeleton className="skeleton-shimmer h-7 w-24 rounded-lg" />
            <Skeleton className="skeleton-shimmer h-7 w-16 rounded-lg" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="skeleton-shimmer h-4 w-1/2" />
          <Skeleton className="skeleton-shimmer h-10 w-full" />
          <Skeleton className="skeleton-shimmer h-10 w-full" />
          <Skeleton className="skeleton-shimmer h-10 w-5/6" />
        </div>
        <div className="flex gap-2 pt-2">
          <Skeleton className="skeleton-shimmer h-11 w-1/2 rounded-xl" />
          <Skeleton className="skeleton-shimmer h-11 w-1/2 rounded-xl" />
        </div>
      </CardContent>
    </Card>
  )
}
