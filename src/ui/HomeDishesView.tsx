import { useEffect, useMemo, useRef, useState } from 'react';
import { allRecipes, fitsProfile, certifiedMeatNote, homeCuisines, priceTable, recipeCostPerServeCents, type FoodProfile, type Profile, type Recipe } from '@culinerity/core';
import { photoFor } from '../assets/photos';
import { keyOf, useI18n } from '../i18n/I18nProvider';
import { dollars, timeAndServes } from './cookNotes';
import { FocusHeading } from './FocusHeading';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';
import { RecipeImage } from './RecipeImage';
import { RecipePage } from './RecipePage';
import { Words } from './Words';

interface Props {
  profile: Profile;
}

const noFood: FoodProfile = { traditions: [], rules: [], allergies: [], occasions: [], dismissed: [] };

/**
 * Home dishes: a cuisine, then a dish, then the recipe with a sample cost per serve. It reads the recipe
 * data on this device and keeps nothing: the choices are plain state and the profile is only read for food rules.
 */
export function HomeDishesView({ profile }: Props) {
  const { t, foodName } = useI18n();
  const food = profile.foodProfile ?? noFood;
  const recipes = useMemo(() => allRecipes(), []);
  const prices = useMemo(() => priceTable(), []);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const cuisines = useMemo(() => homeCuisines(recipes), [recipes]);
  // One picture per cuisine: its first dish whose photo no earlier pill already shows, so the round pills are not all the same plate.
  const pillImage = useMemo(() => {
    const seen = new Set<string>();
    return new Map(cuisines.map((c) => {
      const pick = c.recipeIds.find((id) => { const p = photoFor(id); return p !== undefined && !seen.has(p); }) ?? c.recipeIds[0];
      const p = photoFor(pick);
      if (p) seen.add(p);
      return [c.tradition, pick] as const;
    }));
  }, [cuisines]);
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [dishId, setDishId] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<string | null>(null);

  // Back puts focus on the pill or the row it came from.
  useEffect(() => {
    if (back.current === null) return;
    root.current?.querySelector<HTMLElement>(`[data-home-id="${CSS.escape(back.current)}"]`)?.focus();
    back.current = null;
  }, [cuisine, dishId]);

  const dish = dishId ? byId.get(dishId) : undefined;
  if (dish) {
    return (
      <div ref={root}>
        <RecipePage
          recipe={dish}
          fit={{ fit: fitsProfile(dish.info, food) === 'fits' ? 'fits' : 'check', kitchen: false, certifiedMeat: certifiedMeatNote(dish.info, food.rules) }}
          serves={dish.serves}
          buyLine={t('home.where')}
          onBack={() => {
            back.current = dish.id;
            setDishId(null);
          }}
        />
      </div>
    );
  }

  const fits = (r: Recipe) => fitsProfile(r.info, food) !== 'out';
  const label = (id: string) => t(keyOf('tradition', id));
  const open = cuisine ? cuisines.find((c) => c.tradition === cuisine) : undefined;

  if (open) {
    const rows = open.recipeIds.map((id) => byId.get(id)!).filter(fits);
    return (
      <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
        <div className="grid justify-items-start gap-3">
          <PillButton variant="text" className="-ms-3" onClick={() => { back.current = open.tradition; setCuisine(null); }}>{t('home.all')}</PillButton>
          <FocusHeading>{label(open.tradition)}</FocusHeading>
          <p className="text-base text-pretty text-muted">{t('home.pickDish')}</p>
        </div>
        {rows.length === 0 ? (
          <p className="text-base text-pretty">{t('home.none')}</p>
        ) : (
          <ul className="grid">
            {rows.map((r) => {
              const cents = recipeCostPerServeCents(r, prices);
              return (
                <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-2">
                  <RecipeImage recipeId={r.id} className="mt-1" />
                  <div className="grid min-w-0">
                    <PillButton variant="text" data-home-id={r.id} className="-ms-3 justify-start text-start [overflow-wrap:anywhere]" onClick={() => setDishId(r.id)}>
                      {foodName(r.id, r.name)}
                    </PillButton>
                    <p className="text-sm text-pretty text-muted"><Words of={r.blurb} /></p>
                    <p className="text-sm text-muted">{timeAndServes(r, r.serves, t)}</p>
                    {cents !== null && <p className="text-base font-semibold">{t('recipe.cost', { amount: dollars(cents) })}</p>}
                    {r.info.flags.vegetarian === 'yes' && <p className="text-sm text-muted">{t('rule.vegetarian.label')}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-sm text-pretty text-muted">{t('home.sample')}</p>
      </div>
    );
  }

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <PageHeader photo="budget-harvest">
        <FocusHeading>{t('dest.homedishes')}</FocusHeading>
        <p className="text-base text-pretty text-muted">{t('home.intro')}</p>
      </PageHeader>
      <section aria-labelledby="home-pick" className="grid gap-3">
        <h2 id="home-pick" className="font-display text-[24px]">{t('home.pick')}</h2>
        <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
          {cuisines.map((c) => (
            <li key={c.tradition}>
              <button type="button" data-home-id={c.tradition} onClick={() => setCuisine(c.tradition)} className="focus-ring motion-colors grid w-full justify-items-center gap-1.5 rounded-3xl p-1 text-center">
                <RecipeImage recipeId={pillImage.get(c.tradition)!} size="lg" />
                <span className="text-sm font-semibold text-pretty [overflow-wrap:anywhere]">{label(c.tradition)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-pretty text-muted">{t('home.sample')}</p>
    </div>
  );
}
