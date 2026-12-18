import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { RecipeSearchForm } from './components/RecipeSearchForm'
import { RecipeResultsView, RecipeLoadingState } from './components/RecipeResultsView'
import {
  useGenerateRecipesMutation,
  useGetSavedRecipesQuery,
  useSaveRecipeMutation,
} from '@/store/api/recipesApi'
import { useAppDispatch } from '@/lib/hooks'
import { incrementRecipesGenerated, clearLastGenerated } from '@/store/slices/appSlice'
import type { GeneratedRecipe, RecipeGenerationRequest, SavedRecipeCreate } from '@/types/recipe'
import { AlertTriangle, ArrowLeft, Sparkles } from 'lucide-react'

function getApiErrorDetail(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('data' in error)) return null
  const data = error.data
  if (typeof data !== 'object' || data === null || !('detail' in data)) return null
  return typeof data.detail === 'string' ? data.detail : null
}

function isBadRequest(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 400
}

function getGenerationErrorMessage(error: unknown): string {
  if (isBadRequest(error)) {
    return (
      getApiErrorDetail(error) ??
      'Обрані продукти не відповідають веганському режиму. Перевірте список продуктів.'
    )
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error.status === 504 || error.status === 'TIMEOUT_ERROR')
  ) {
    return 'Генерація триває довше, ніж очікувалося. Спробуйте повторити запит.'
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error.status === 503 || error.status === 'FETCH_ERROR')
  ) {
    return 'Сервіс генерації тимчасово недоступний. Спробуйте повторити запит трохи згодом.'
  }

  if (typeof error === 'object' && error !== null && 'status' in error && error.status === 502) {
    return (
      getApiErrorDetail(error) ??
      'Не вдалося отримати рецепти. Перевірте список продуктів і спробуйте ще раз.'
    )
  }

  return 'Перевірте продукти й спробуйте ще раз.'
}

export function RecipeGeneratorPage() {
  const dispatch = useAppDispatch()
  const [generationState, setGenerationState] = useState<'idle' | 'generating' | 'results'>('idle')
  const [generatedRecipes, setGeneratedRecipes] = useState<GeneratedRecipe[]>([])
  const [lastRequest, setLastRequest] = useState<RecipeGenerationRequest | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [saveRecipe, { isLoading: isSaving }] = useSaveRecipeMutation()
  const { data: savedRecipes = [] } = useGetSavedRecipesQuery()
  const [generateRecipes, { isError, error: generationError }] = useGenerateRecipesMutation()

  const handleGenerate = async (request: RecipeGenerationRequest) => {
    setLastRequest(request)
    setGenerationState('generating')

    try {
      const response = await generateRecipes(request).unwrap()

      setGeneratedRecipes(response.recipes)
      setGenerationState('results')
      dispatch(incrementRecipesGenerated())
    } catch {
      setGeneratedRecipes([])
      setGenerationState('results')
    }
  }

  const handleSaveRecipe = async (recipe: SavedRecipeCreate) => {
    try {
      await saveRecipe(recipe).unwrap()
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  const handleTryAgain = () => {
    setGenerationState('idle')
    setGeneratedRecipes([])
    dispatch(clearLastGenerated())
  }

  const savedRecipeIds = new Set(savedRecipes.map((recipe) => recipe.title))

  return (
    <div className="page-wrap">
      {generationState === 'idle' && (
        <div className="grid items-center gap-8 lg:grid-cols-[1.04fr_.96fr] lg:gap-12">
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <p className="page-eyebrow">
              <Sparkles size={15} /> Смачно починається вдома
            </p>
            <h1 className="page-title">
              Що є на кухні — <em>те й натхнення</em>
            </h1>
            <p className="page-lede">
              Оберіть продукти, а SmartChef підкаже, що з них приготувати сьогодні.
            </p>
            <div className="form-panel">
              <RecipeSearchForm onGenerate={handleGenerate} />
            </div>
          </section>

          <aside
            className="food-feature animate-in fade-in zoom-in-95 duration-700"
            aria-label="Ідеї для домашніх страв"
          >
            <img
              src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85"
              alt="Яскрава миска зі свіжими овочами та зеленню"
              loading="eager"
            />
            <div className="food-feature-copy">
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-200" /> Ваші продукти, нові ідеї
              </span>
              <h2>Менше планів. Більше смаку.</h2>
              <p>Почніть із того, що вже маєте. Решту підкаже натхнення.</p>
            </div>
          </aside>
        </div>
      )}

      {generationState === 'generating' && <RecipeLoadingState />}

      {generationState === 'results' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
          {isError ? (
            <div
              className="mx-auto max-w-xl rounded-2xl border border-amber-300/70 bg-amber-50/90 p-8 text-center shadow-lg shadow-foreground/5"
              role="alert"
              aria-live="assertive"
            >
              <p className="page-eyebrow justify-center text-amber-800">
                <AlertTriangle size={15} />
                {isBadRequest(generationError)
                  ? 'Несумісність із веганським фільтром'
                  : 'На кухні сталася заминка'}
              </p>
              <h1 className="mt-3 font-serif text-3xl text-amber-950">
                {isBadRequest(generationError)
                  ? 'Перевірте список продуктів'
                  : 'Не вдалося зібрати ідеї'}
              </h1>
              <p className="mt-2 text-amber-900">{getGenerationErrorMessage(generationError)}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {!isBadRequest(generationError) && lastRequest && (
                  <Button onClick={() => void handleGenerate(lastRequest)} className="gap-2">
                    <Sparkles size={16} /> Повторити спробу
                  </Button>
                )}
                <Button
                  onClick={handleTryAgain}
                  variant="outline"
                  className={isBadRequest(generationError) ? '' : 'gap-2'}
                >
                  {isBadRequest(generationError) ? (
                    <>
                      <ArrowLeft size={16} /> До форми
                    </>
                  ) : (
                    'Змінити продукти'
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="page-eyebrow">
                    <Sparkles size={15} /> Свіжі ідеї для вас
                  </p>
                  <h1 className="page-title mt-2 text-4xl">Ось що можна приготувати</h1>
                </div>
                <Button
                  onClick={handleTryAgain}
                  variant="outline"
                  className="gap-2 self-start sm:self-auto"
                >
                  <ArrowLeft size={16} /> Змінити продукти
                </Button>
              </div>
              <RecipeResultsView
                recipes={generatedRecipes}
                onSave={handleSaveRecipe}
                isSaving={isSaving}
                savedRecipeIds={savedRecipeIds}
                onTryAgain={handleTryAgain}
              />
              {saveError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-card px-4 py-3 text-center text-sm text-destructive"
                >
                  Не вдалося зберегти рецепт. Спробуйте ще раз.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
