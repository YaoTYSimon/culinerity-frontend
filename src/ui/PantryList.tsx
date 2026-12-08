import { useId, useState, type FormEvent } from 'react';
import { dateStatus, dateStatusPhrase, parseGrams, type AddItemError, type DateKind, type DateStatus, type ItemEdit, type PantryItem, type Phrase } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';
import { INPUT_CLASS } from './formParts';
import { SHOW_FIRST } from './pantryCopy';
import { PillButton } from './PillButton';
import { BothWords } from './Words';
import { useContentText } from '../i18n/contentText';

interface Props {
  items: PantryItem[];
  now: Date;
  highRisk: ReadonlySet<string>;
  /** `neighbour` is the row that sits next to the removed one, for focus. */
  onRemove: (item: PantryItem, neighbour: string | null) => void;
  /** Returns an error code when the edit was refused. */
  onEdit: (id: string, edit: ItemEdit) => AddItemError | undefined;
}

type Group = 'soon' | 'have' | 'aside';
const GROUPS: { key: Group }[] = [{ key: 'soon' }, { key: 'have' }, { key: 'aside' }];
interface Row { item: PantryItem; status: DateStatus; say: Phrase | null }

const groupOf = (s: DateStatus): Group => (!s.usable ? 'aside' : s.status === 'soon' || s.status === 'today' ? 'soon' : 'have');

export const formatGrams = (g: number): string => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);
const KINDS: DateKind[] = ['use-by', 'best-before', 'cooked', 'opened'];

function EditForm({ item, onEdit }: { item: PantryItem; onEdit: Props['onEdit'] }) {
  const t = useT();
  const BAD_AMOUNT = t('pantry.err.bad-grams');
  const ids = useId();
  const [amount, setAmount] = useState(item.grams ? formatGrams(item.grams) : '');
  const [kind, setKind] = useState<DateKind | undefined>(item.dateKind);
  const [day, setDay] = useState(item.date ?? '');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const grams = amount.trim() === '' ? null : parseGrams(amount);
    if (grams === null && amount.trim() !== '') return setError(BAD_AMOUNT);
    if (day !== '' && !kind) return setError(t('pantry.chooseKind'));
    if (day === '' && kind) return setError(t('pantry.pickDate'));
    const refused = onEdit(item.id, { grams, date: kind && day ? { kind, day } : null });
    setError(refused ? t(`pantry.err.${refused}`) : '');
  };
  return (
    <form onSubmit={submit} className="grid gap-3 pb-2 pt-1">
      <div>
        <label htmlFor={`${ids}-g`} className="mb-2 block text-sm font-medium">{t('pantry.amount')}</label>
        <input id={`${ids}-g`} type="text" inputMode="decimal" autoComplete="off" className={INPUT_CLASS} value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={error === BAD_AMOUNT} aria-describedby={error ? `${ids}-e` : undefined} />
        <p className="mt-1 px-5 text-sm text-muted">{t('pantry.amountHint')}</p>
      </div>
      <div role="group" aria-label={t('pantry.dateWhat')} className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <PillButton key={k} variant={kind === k ? 'primary' : 'surface'} aria-pressed={kind === k} onClick={() => setKind(kind === k ? undefined : k)}>{t(`pantry.kind.${k}`)}</PillButton>
        ))}
      </div>
      <div>
        <label htmlFor={`${ids}-d`} className="mb-2 block text-sm font-medium">{t('common.date')}</label>
        <input id={`${ids}-d`} type="date" className={INPUT_CLASS} value={day} onChange={(e) => setDay(e.target.value)} />
      </div>
      {error && <p id={`${ids}-e`} className="px-5 text-sm font-semibold text-pretty">{error}</p>}
      <div>
        <PillButton type="submit" variant="surface" aria-label={t('pantry.saveName', { name: item.name })}>{t('common.save')}</PillButton>
      </div>
    </form>
  );
}

function ItemRow({ row, neighbour, onRemove, onEdit }: { row: Row; neighbour: string | null; onRemove: Props['onRemove']; onEdit: Props['onEdit'] }) {
  const t = useT();
  const { item, status } = row;
  const { tx } = useContentText();
  const name = item.ingredientId ? tx(item.name) : item.name;
  return (
    <li className="grid py-1">
      <div className="flex min-h-11 items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className="block break-words text-base font-semibold [overflow-wrap:anywhere]">{name}</span>
          {(item.grams || row.say) && (
            <span className="block text-sm text-pretty text-muted">
              {item.grams ? formatGrams(item.grams) : ''}
              {item.grams && row.say ? ' · ' : ''}
              {row.say && <BothWords of={row.say} />}
            </span>
          )}
          {item.ingredientId === undefined && <span className="block text-sm text-pretty text-muted">{t('pantry.noDetails')}</span>}
        </span>
        <PillButton variant="text" data-remove-id={item.id} className="shrink-0 text-sm" aria-label={t('pantry.removeName', { name })} onClick={() => onRemove(item, neighbour)}>{t('common.remove')}</PillButton>
      </div>
      <Disclosure printOpen={false} summary={<>{t('pantry.edit')}<span className="sr-only"> {name}</span></>}>
        <EditForm item={item} onEdit={onEdit} />
      </Disclosure>
    </li>
  );
}

/** The pantry, grouped by what the dates say: use soon, in your pantry, set aside. The first 50 show until "Show all". */
export function PantryList({ items, now, highRisk, onRemove, onEdit }: Props) {
  const t = useT();
  const [all, setAll] = useState(false);
  const rows: Row[] = items.map((item) => {
    const risky = item.ingredientId !== undefined && highRisk.has(item.ingredientId);
    return { item, status: dateStatus(item, now, risky), say: dateStatusPhrase(item, now, risky) };
  });
  const ordered = GROUPS.flatMap((g) => rows.filter((r) => groupOf(r.status) === g.key));
  const shown = all ? ordered : ordered.slice(0, SHOW_FIRST);
  return (
    <div className="grid gap-4">
      {GROUPS.map((g) => {
        const inGroup = shown.filter((r) => groupOf(r.status) === g.key);
        if (inGroup.length === 0) return null;
        return (
          <div key={g.key} className="grid gap-1">
            <h3 className="text-base font-semibold text-muted">{t(`pantry.group.${g.key}`)}</h3>
            <ul aria-label={t(`pantry.group.${g.key}`)} className="grid">
              {inGroup.map((r) => {
                const at = shown.indexOf(r);
                return <ItemRow key={r.item.id} row={r} neighbour={(shown[at + 1] ?? shown[at - 1])?.item.id ?? null} onRemove={onRemove} onEdit={onEdit} />;
              })}
            </ul>
          </div>
        );
      })}
      {!all && ordered.length > SHOW_FIRST && (
        <div><PillButton variant="surface" onClick={() => setAll(true)}>{t('pantry.showAll', { n: ordered.length })}</PillButton></div>
      )}
    </div>
  );
}
