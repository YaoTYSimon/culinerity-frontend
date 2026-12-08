import { useEffect, useMemo, useRef, useState } from 'react';
import { addMissingToList, allRecipes, allSubstitutions, DEFAULT_SERVES, ingredientName, matchRecipes, pantryIngredients, priceTable, suggestAdditions, type EquipmentId, type PantryState, type Profile, type MessageKey, type RecipeMatch } from '@culinerity/core';
import { KITCHEN_TEXT } from '../content/uiText';
import { useContentText } from '../i18n/contentText';
import { useI18n } from '../i18n/I18nProvider';
import { listNames } from '../i18n/labels';
import { defaultId } from './AddSpend';
import { Disclosure } from './Disclosure';
import { KitchenPicker } from './KitchenPicker';
import { hasFoodRules, noteLines } from './cookNotes';
import { FocusHeading } from './FocusHeading';
import { PageHeader } from './PageHeader';
import { withPantry, withShopping } from './pantryProfile';
import { ActionPill } from './ActionPill';
import { DEST_ICONS } from './destinationIcons';
import { PillButton } from './PillButton';
import { RecipePage } from './RecipePage';
import { RecipePicks } from './RecipePicks';
import { RecipeRow } from './RecipeRow';
import { ServesStepper } from './ServesStepper';
import { UndoStatus } from './UndoStatus';
import type { NavTarget } from './views';

interface Props {
  profile: Profile;
  onProfile: (next: Profile) => void;
  now: Date;
  onNavigate: (to: NavTarget) => void;
  /** Open this recipe straight away (from a swap's 'Cook it'); read once when the view opens. */
  openRecipeId?: string | null;
  onOpened?: () => void;
  /** Injected in tests. */
  newId?: () => string;
}

const EMPTY: PantryState = { items: [], staples: [], serves: DEFAULT_SERVES };
const TIERS = ['now', 'one', 'few'] as const;
const TIER_KEY = { now: 'cook.now', one: 'cook.one', few: 'cook.few' } as const;

/** A calm sentence with one link; never a blank screen. */
function Nothing({ text, linkLabel, icon, onLink }: { text: string; linkLabel: string; icon: 'pantry' | 'food'; onLink: () => void }) {
  const Icon = DEST_ICONS[icon];
  return (
    <div className="grid gap-3">
      <p className="text-base text-pretty">{text}</p>
      <ActionPill icon={<Icon />} onClick={onLink}>{linkLabel}</ActionPill>
    </div>
  );
}

/** Cook with what you have: recipes ranked by what the pantry covers, and the recipe page. All matching happens on this device. */
export function CookView({ profile, onProfile, now, onNavigate, openRecipeId = null, onOpened, newId = defaultId }: Props) {
  const { t, language } = useI18n();
  const { tx } = useContentText();
  const pantry = profile.pantry ?? EMPTY;
  const shopping = profile.shoppingList ?? [];
  const food = profile.foodProfile;
  const recipes = useMemo(() => allRecipes(), []);
  const highRisk = useMemo(() => new Set(pantryIngredients().filter((i) => i.highRisk).map((i) => i.id)), []);
  const prices = useMemo(() => priceTable(), []);
  const [openId, setOpenId] = useState<string | null>(openRecipeId);
  useEffect(() => { if (openRecipeId !== null) onOpened?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const result = useMemo(
    () => matchRecipes({ recipes, pantry, food, now, prices, substitutions: allSubstitutions(), highRisk, keep: openId ?? undefined }),
    [recipes, pantry, food, now, prices, highRisk, openId],
  );

  const [message, setMessage] = useState<{ text: () => string; n?: number; restore: (() => void) | null } | null>(null);
  const focusRow = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // Back from a recipe puts focus on the row it came from.
  useEffect(() => {
    if (openId !== null || focusRow.current === null) return;
    root.current?.querySelector<HTMLElement>(`[data-recipe-id="${CSS.escape(focusRow.current)}"]`)?.focus();
    focusRow.current = null;
  }, [openId]);

  const setServes = (serves: number) => onProfile(withPantry(profile, { ...pantry, serves }));
  const stepper = <ServesStepper serves={pantry.serves} onChange={setServes} />;
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const notesFor = (m: RecipeMatch) => noteLines(m, pantry.items, t, tx);

  const open = openId ? [...result.matches, ...result.blocked].find((m) => m.recipeId === openId) : undefined;
  const openRecipe = open ? byId.get(open.recipeId) : undefined;
  if (open && openRecipe) {
    const addMissing = () => {
      const before = shopping;
      const r = addMissingToList(shopping, open.missing, openRecipe.id, now, newId);
      if (r.added === 0) return setMessage({ text: () => KITCHEN_TEXT.alreadyListed, restore: null });
      onProfile(withShopping(profile, r.list));
      setMessage({
        text: () => (r.added === 1 ? KITCHEN_TEXT.addedOne : KITCHEN_TEXT.addedMany),
        n: r.added,
        restore: () => {
          onProfile(withShopping(profile, before));
          setMessage({ text: () => t('common.putBack'), restore: null });
        },
      });
    };
    return (
      <div ref={root}>
        <RecipePage
          recipe={openRecipe}
          match={open}
          serves={pantry.serves}
          notes={notesFor(open)}
          servesControl={stepper}
          onAddMissing={addMissing}
          onBack={() => {
            focusRow.current = openRecipe.id;
            setMessage(null);
            setOpenId(null);
          }}
          status={
            <div className="grid justify-items-start gap-1">
              <UndoStatus text={message ? tx(message.text(), message.n === undefined ? undefined : { n: message.n }) : null} onUndo={message?.restore ?? null} />
              {shopping.length > 0 && <PillButton variant="text" className="-ms-3" onClick={() => onNavigate('pantry')}>{t('shopping.title')}</PillButton>}
            </div>
          }
        />
      </div>
    );
  }

  const noPantry = pantry.items.length === 0 && pantry.staples.length === 0;
  const freeTextOnly = !noPantry && pantry.staples.length === 0 && pantry.items.every((i) => i.ingredientId === undefined);
  const hasNow = result.matches.some((m) => m.tier === 'now');
  const suggestions = suggestAdditions(result.matches).map((id) => tx(ingredientName(id)));
  const goPantry = () => onNavigate('pantry');
  const setEquipment = (equipment: EquipmentId[]) => onProfile(withPantry(profile, { ...pantry, equipment }));
  const blocked = result.blocked.length > 0 && (
    <section aria-label={t('cook.blocked')}>
      <Disclosure printOpen={false} summary={<>{t('cook.blocked')} <span className="font-normal text-muted">{result.blocked.length}</span></>}>
        <ul className="grid">
          {result.blocked.map((m) => (
            <RecipeRow key={m.recipeId} recipe={byId.get(m.recipeId)!} match={m} serves={pantry.serves} notes={[t('cook.needs', { list: listNames(m.lacks.map((id) => t(`equip.need.${id}` as MessageKey)), language.tag) }), ...notesFor(m)]} onOpen={setOpenId} />
          ))}
        </ul>
      </Disclosure>
    </section>
  );

  let body;
  if (noPantry) body = <Nothing text={t('cook.noPantry')} linkLabel={t('cook.goPantry')} icon="pantry" onLink={goPantry} />;
  else if (freeTextOnly) body = <Nothing text={t('cook.freeText')} linkLabel={t('cook.searchList')} icon="pantry" onLink={goPantry} />;
  else if (result.matches.length === 0 && result.blocked.length > 0) body = <p className="text-base text-pretty">{t('cook.nothingKitchen')}</p>;
  else if (result.matches.length === 0) {
    body = result.hidden > 0
      ? <Nothing text={t('cook.allHidden')} linkLabel={t('cook.changeFood')} icon="food" onLink={() => onNavigate('food')} />
      : <Nothing text={t('cook.nothingClose')} linkLabel={t('cook.goPantry')} icon="pantry" onLink={goPantry} />;
  } else {
    body = (
      <>
        {!hasNow && (suggestions.length > 0
          ? <p className="text-base text-pretty">{`${t('cook.nothingNow')} ${t('cook.addHelp', { list: suggestions.join('; ') })}`}</p>
          : <Nothing text={t('cook.nothingNowAdd')} linkLabel={t('cook.goPantry')} icon="pantry" onLink={goPantry} />)}
        <RecipePicks matches={result.matches} byId={byId} onOpen={setOpenId} />
        {TIERS.map((tier) => {
          const rows = result.matches.filter((m) => m.tier === tier);
          if (rows.length === 0) return null;
          return (
            <section key={tier} aria-labelledby={`cook-${tier}`} className="grid gap-1">
              <h2 id={`cook-${tier}`} className="font-display text-[24px]">{t(TIER_KEY[tier])}</h2>
              <ul className="grid">
                {rows.map((m) => (
                  <RecipeRow key={m.recipeId} recipe={byId.get(m.recipeId)!} match={m} serves={pantry.serves} notes={notesFor(m)} onOpen={setOpenId} />
                ))}
              </ul>
            </section>
          );
        })}
      </>
    );
  }

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <PageHeader photo="budget-harvest">
        <div className="grid justify-items-start gap-3">
          <FocusHeading>{t('cook.title')}</FocusHeading>
          {stepper}
        </div>
      </PageHeader>
      <div className="grid justify-items-start gap-3">
        {hasFoodRules(food) && <p className="text-sm text-pretty text-muted">{t('cook.rules')}</p>}
        {result.hidden > 0 && result.matches.length > 0 && (
          <p className="text-sm text-pretty text-muted">{t('cook.hidden', { n: result.hidden })}</p>
        )}
      </div>
      <KitchenPicker have={pantry.equipment ?? []} onChange={setEquipment} />
      {body}
      {blocked}
    </div>
  );
}
