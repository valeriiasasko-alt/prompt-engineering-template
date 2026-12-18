import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Input } from '@/components/ui/input'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import { setIngredients, setDietType, setCookingTime } from '@/store/slices/appSlice'
import type { DietType, RecipeGenerationRequest } from '@/types/recipe'
import { useState, type FormEvent } from 'react'
import { ChefHat, Clock3, Leaf, Sparkles } from 'lucide-react'
import { getVeganIngredientError } from '../veganValidation'

interface RecipeSearchFormProps {
  onGenerate: (request: RecipeGenerationRequest) => void
}

export function RecipeSearchForm({ onGenerate }: RecipeSearchFormProps) {
  const dispatch = useAppDispatch()
  const { ingredients, dietType, cookingTime } = useAppSelector((state) => state.app.recipeSearch)
  const [localIngredients, setLocalIngredients] = useState(ingredients)
  const [ingredientsError, setIngredientsError] = useState('')

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const normalizedIngredients = localIngredients.trim()
    if (normalizedIngredients.length < 3) {
      setIngredientsError('Вкажіть щонайменше три символи зі списку продуктів.')
      return
    }
    if (dietType === 'vegan') {
      const veganError = getVeganIngredientError(normalizedIngredients)
      if (veganError) {
        setIngredientsError(veganError)
        return
      }
    }
    setIngredientsError('')
    dispatch(setIngredients(normalizedIngredients))
    onGenerate({
      ingredients: normalizedIngredients,
      diet_type: dietType,
      cooking_time: cookingTime.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="ingredients" className="form-label">
          Що є у вас?
        </Label>
        <Textarea
          id="ingredients"
          aria-invalid={Boolean(ingredientsError)}
          aria-describedby={ingredientsError ? 'ingredients-error' : undefined}
          maxLength={500}
          value={localIngredients}
          onChange={(e) => {
            setLocalIngredients(e.target.value)
            setIngredientsError('')
          }}
          placeholder="Наприклад: курка, яйця, картопля, помідори"
          className="min-h-32 resize-y rounded-xl border-border bg-background px-4 py-3 text-base shadow-sm transition focus-visible:border-primary focus-visible:ring-primary/20"
        />
        <p className="field-note">
          <span>Перелічіть продукти через кому</span>
          <span className="field-note-count">{localIngredients.length}/500</span>
        </p>
        {ingredientsError && (
          <p id="ingredients-error" role="alert" className="text-sm font-medium text-destructive">
            {ingredientsError}
          </p>
        )}
      </div>

      <fieldset className="space-y-2.5">
        <legend className="form-label mb-2">Ваш стиль харчування</legend>
        <RadioGroup
          aria-label="Тип харчування"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          value={dietType}
          onValueChange={(value) => {
            dispatch(setDietType(value as DietType))
            setIngredientsError('')
          }}
        >
          <div className="diet-choice" data-selected={dietType === 'regular'}>
            <RadioGroupItem value="regular" id="regular" className="shrink-0" />
            <Label htmlFor="regular" className="diet-choice-copy cursor-pointer">
              <span className="font-semibold">Звичайне</span>
              <small>Усі улюблені продукти</small>
            </Label>
          </div>
          <div className="diet-choice" data-selected={dietType === 'vegan'}>
            <RadioGroupItem value="vegan" id="vegan" className="shrink-0" />
            <Label htmlFor="vegan" className="diet-choice-copy cursor-pointer">
              <span className="font-semibold">Веганське</span>
              <small className="inline-flex items-center gap-1">
                <Leaf size={12} /> Лише рослинне
              </small>
            </Label>
          </div>
        </RadioGroup>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="cookingTime" className="form-label flex items-center gap-2">
          <Clock3 size={16} className="text-primary" /> Час приготування{' '}
          <span className="font-normal text-muted-foreground">(необов'язково)</span>
        </Label>
        <Input
          id="cookingTime"
          type="text"
          maxLength={50}
          value={cookingTime}
          onChange={(e) => dispatch(setCookingTime(e.target.value))}
          placeholder="Наприклад: до 30 хв"
          className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
        />
      </div>

      <Button
        type="submit"
        disabled={localIngredients.trim().length < 3}
        className="h-12 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/15 transition hover:-translate-y-0.5"
      >
        <Sparkles size={18} /> Згенерувати рецепти
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ChefHat size={14} /> Дві свіжі ідеї з ваших продуктів
      </p>
    </form>
  )
}
