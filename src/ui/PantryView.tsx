import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addItem, pantryIngredients, removeItem, setStaple, STARTER_IDS, updateItem,
  type ItemEdit, type PantryItem, type PantryState, type Profile, type ShoppingEntry, clearPantry, DEFAULT_SERVES,
} from '@culinerity/core';
import { useContentText } from '../i18n/contentText';
import { useT } from '../i18n/I18nProvider';
import { defaultId } from './AddSpend';
import { FocusHeading } from './FocusHeading';
import { STAPLE_IDS } from './pantryCopy';
import { PantryAdd } from './PantryAdd';
import { PantryList } from './PantryList';
import { withPantry, withShopping } from './pantryProfile';
import { PillButton } from './PillButton';
import { ShoppingList } from './ShoppingList';
import { UndoStatus } from './UndoStatus';
import type { NavTarget } from './views';

interface Props {
  profile: Profile;
  /** Called with the whole updated profile. */
  onProfile: (next: Profile) => void;
  now: Date;
  onNavigate: (to: NavTarget) => void;
  /** Injected in tests. */
  newId?: () => string;
}

const EMPTY: PantryState = { items: [], staples: [], serves: DEFAULT_SERVES };

type Message = { text: string; restore: ((p: Profile) => Profile) | null };

/** My pantry: what the person has, in two taps or a few words. Everything stays on this device. */
export function PantryView({ profile, onProfile, now, onNavigate, newId = defaultId }: Props) {
  const t = useT();
  const pantry = profile.pantry ?? EMPTY;
  const shopping = profile.shoppingList ?? [];
  const ingredients = useMemo(() => pantryIngredients(), []);
  const known = useMemo(() => new Set(ingredients.map((i) => i.id)), [ingredients]);
  const highRisk = useMemo(() => new Set(ingredients.filter((i) => i.highRisk).map((i) => i.id)), [ingredients]);
  const starters = STARTER_IDS.filter((id) => known.has(id));
  const staples = STAPLE_IDS.filter((id) => known.has(id));
  const { tx } = useContentText();
  const nameOf = (id: string) => ingredients.find((i) => i.id === id)?.name ?? id;
  /** A listed ingredient in the chosen language; the person's own words stay as typed. */
  const shownName = (e: { ingredientId?: string; name: string }) => (e.ingredientId ? tx(e.name) : e.name);

  const [message, setMessage] = useState<Message | null>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<{ id: string | null } | null>(null);

  // After a row is removed, focus lands on its neighbour's Remove button, or the list heading.
  useEffect(() => {
    const pending = focusAfter.current;
    if (!pending) return;
    focusAfter.current = null;
    const target = pending.id ? list.current?.querySelector<HTMLElement>(`[data-remove-id="${CSS.escape(pending.id)}"]`) : null;
    (target ?? listHeading.current)?.focus();
  }, [profile]);

  const say = (text: string) => setMessage({ text, restore: null });
  /** Save a new profile and say what happened, with Undo putting the earlier pantry or list back. */
  const commit = (next: Profile, text: string, restore: (p: Profile) => Profile) => {
    onProfile(next);
    setMessage({ text, restore });
  };
  const changePantry = (state: PantryState, text: string) => {
    const before = pantry;
    commit(withPantry(profile, state), text, (p) => withPantry(p, before));
  };
  const changeShopping = (next: ShoppingEntry[], text: string) => {
    const before = shopping;
    commit(withShopping(profile, next), text, (p) => withShopping(p, before));
  };

  const add = (entry: { ingredientId?: string; name: string }): boolean => {
    const r = addItem(pantry, entry, now, newId);
    if (r.error) {
      say(t(`pantry.err.${r.error}`));
      return false;
    }
    changePantry(r.state, t('pantry.added', { name: shownName(entry) }));
    return true;
  };
  const toggleStarter = (ingredientId: string, name: string, on: boolean) => {
    if (on) return void add({ ingredientId, name });
    changePantry({ ...pantry, items: pantry.items.filter((i) => i.ingredientId !== ingredientId || i.date !== undefined) }, t('pantry.removed', { name: tx(name) }));
  };
  const remove = (item: PantryItem, neighbour: string | null) => {
    focusAfter.current = { id: neighbour };
    changePantry(removeItem(pantry, item.id).state, t('pantry.removed', { name: shownName(item) }));
  };
  const edit = (id: string, change: ItemEdit) => {
    const r = updateItem(pantry, id, change, now);
    if (r.error) return r.error;
    const item = pantry.items.find((i) => i.id === id);
    const name = item ? shownName(item) : '';
    changePantry(r.state, t('pantry.savedItem', { name }));
    return undefined;
  };
  const undo = () => {
    if (!message?.restore) return;
    onProfile(message.restore(profile));
    say(t('common.putBack'));
    listHeading.current?.focus();
  };

  const empty = pantry.items.length === 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <div className="grid gap-3">
        <FocusHeading>{t('pantry.title')}</FocusHeading>
        <p className="text-base text-pretty text-muted">{t('pantry.intro')}</p>
      </div>

      <PantryAdd ingredients={ingredients} starters={starters} isOn={(id) => pantry.items.some((i) => i.ingredientId === id && i.date === undefined)} onAdd={add} onToggleStarter={toggleStarter} />
      <p className="text-sm text-pretty text-muted">{t('pantry.shared')}</p>

      <UndoStatus text={message?.text ?? null} onUndo={message?.restore ? undo : null} />

      <section aria-labelledby="pantry-list" className="grid gap-2">
        <h2 id="pantry-list" ref={listHeading} tabIndex={-1} className="font-display text-[24px] outline-none">{t('pantry.yours')}</h2>
        <div ref={list}>
          {empty ? (
            <p className="text-base text-pretty text-muted">{t('pantry.empty')}</p>
          ) : (
            <PantryList items={pantry.items} now={now} highRisk={highRisk} onRemove={remove} onEdit={edit} />
          )}
        </div>
        {!(empty && pantry.staples.length === 0) && (
          <div>
            <PillButton variant="text" className="-ms-3" onClick={() => changePantry(clearPantry(pantry).state, t('pantry.cleared'))}>{t('pantry.clear')}</PillButton>
          </div>
        )}
      </section>

      <section aria-labelledby="pantry-staples" className="grid gap-2">
        <h2 id="pantry-staples" className="font-display text-[24px]">{t('pantry.staples')}</h2>
        <p className="text-sm text-pretty text-muted">{t('pantry.staplesHint')}</p>
        <div role="group" aria-labelledby="pantry-staples" className="flex flex-wrap gap-2">
          {staples.map((id) => {
            const on = pantry.staples.includes(id);
            return (
              <PillButton key={id} variant={on ? 'primary' : 'surface'} aria-pressed={on} onClick={() => onProfile(withPantry(profile, setStaple(pantry, id, !on)))}>
                {tx(nameOf(id))}
              </PillButton>
            );
          })}
        </div>
      </section>

      {shopping.length > 0 && <ShoppingList list={shopping} onChange={changeShopping} onNavigate={onNavigate} />}
    </div>
  );
}
