import { Plus } from 'lucide-react'
import { goBack, navigate } from '../../app/router'
import { PageHeader } from '../../components/Shell'
import { Button, Segmented } from '../../components/ui'
import { useList } from '../../store/StoreProvider'
import RecipeList from './RecipeList'
import RecipeView from './RecipeView'
import RecipeEditor from './RecipeEditor'
import MealWeek from './MealWeek'

const TABS = [
  { value: 'recettes', label: 'Recettes' },
  { value: 'semaine', label: 'Repas de la semaine' },
]

// Routes : cuisine, cuisine/semaine, cuisine/recette/<id>, cuisine/recette/<id>/modifier, cuisine/nouvelle?nom=
export default function Cuisine({ route }) {
  const recipes = useList('recipes')
  const [, sub, id, action] = route.parts
  const tab = sub === 'semaine' ? 'semaine' : 'recettes'
  const recipe = sub === 'recette' ? recipes.find((r) => r.id === id) : null
  const editing = sub === 'nouvelle' || (recipe && action === 'modifier')
  const count = recipes.length

  return (
    <>
      <PageHeader
        lead="Ta"
        em="cuisine"
        meta={count ? `${count} recette${count > 1 ? 's' : ''} dans ton carnet.` : 'Ton carnet de recettes et les repas de la semaine.'}
        actions={
          <Button onClick={() => navigate('cuisine/nouvelle')}>
            <Plus size={18} aria-hidden /> Nouvelle recette
          </Button>
        }
      />
      <Segmented
        label="Rubrique"
        options={TABS}
        value={tab}
        onChange={(v) => navigate(v === 'semaine' ? 'cuisine/semaine' : 'cuisine', { replace: true })}
        className="mb-6 phone:flex"
      />
      {tab === 'semaine' ? <MealWeek route={route} recipes={recipes} /> : <RecipeList recipes={recipes} />}

      {recipe && !editing && (
        <RecipeView
          key={recipe.id}
          recipe={recipe}
          onClose={() => goBack('cuisine')}
          onEdit={() => navigate(`cuisine/recette/${recipe.id}/modifier`)}
        />
      )}
      {editing && (
        <RecipeEditor key={recipe?.id || 'nouvelle'} recipe={recipe} initialName={route.params.nom} recipes={recipes} />
      )}
    </>
  )
}
