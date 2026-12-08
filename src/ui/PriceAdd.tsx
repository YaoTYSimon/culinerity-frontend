import { useStoreName } from './useStoreName';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { isDay, MAX_ITEM, MAX_PRICE_CENTS, parseMoney, PRICE_STORES, type PriceEntry, type PriceStore } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { INPUT_CLASS } from './formParts';
import { ActionPill } from './ActionPill';
import { ACTION_ICONS } from './destinationIcons';
import { PillButton } from './PillButton';

interface Props {
  today: string;
  /** Names already logged, offered as suggestions. */
  known: string[];
  /** Pre-filled item (from "Log again"). */
  item?: string;
  onSave: (entry: Omit<PriceEntry, 'id'>) => void;
  onCancel: () => void;
}

/** Item, price, store pills and day: one short form. Keeps the store and day between saves. */
export function PriceAdd({ today, known, item: initial = '', onSave, onCancel }: Props) {
  const t = useT();
  const ids = useId();
  const itemRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const [item, setItem] = useState(initial);
  const [price, setPrice] = useState('');
  const storeName = useStoreName();
  const [store, setStore] = useState<PriceStore>('Coles');
  const [day, setDay] = useState(today);
  const [errors, setErrors] = useState<{ item?: string; price?: string; day?: string }>({});

  useEffect(() => (initial ? priceRef : itemRef).current?.focus(), [initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = item.trim();
    const dollars = parseMoney(price, { allowZero: false, max: MAX_PRICE_CENTS / 100 });
    const next = {
      item: name === '' ? t('prices.errItem') : undefined,
      price: dollars === null ? t('prices.errPrice') : undefined,
      day: !isDay(day) || day > today ? t('prices.errDay') : undefined,
    };
    setErrors(next);
    if (next.item) return itemRef.current?.focus();
    if (next.price) return priceRef.current?.focus();
    if (next.day || dollars === null) return;
    onSave({ item: name, cents: Math.round(dollars * 100), store, day });
    setItem('');
    setPrice('');
    itemRef.current?.focus();
  };

  return (
    <form aria-label={t('prices.add')} className="grid gap-4" onSubmit={submit} noValidate>
      <div>
        <label htmlFor={`${ids}-item`} className="mb-2 block text-sm font-medium">{t('prices.item')}</label>
        <input
          ref={itemRef} id={`${ids}-item`} className={INPUT_CLASS} value={item} maxLength={MAX_ITEM} list={`${ids}-known`} autoComplete="off"
          aria-invalid={!!errors.item} aria-describedby={errors.item ? `${ids}-item-e` : undefined}
          onChange={(e) => setItem(e.currentTarget.value)}
        />
        <datalist id={`${ids}-known`}>{known.map((k) => <option key={k} value={k} />)}</datalist>
        {errors.item && <p id={`${ids}-item-e`} className="mt-2 px-5 text-sm font-semibold">{errors.item}</p>}
      </div>
      <div>
        <label htmlFor={`${ids}-price`} className="mb-2 block text-sm font-medium">{t('prices.price')}</label>
        <input
          ref={priceRef} id={`${ids}-price`} inputMode="decimal" className={INPUT_CLASS} value={price} autoComplete="off"
          aria-invalid={!!errors.price} aria-describedby={errors.price ? `${ids}-price-e` : undefined}
          onChange={(e) => setPrice(e.currentTarget.value)}
        />
        {errors.price && <p id={`${ids}-price-e`} className="mt-2 px-5 text-sm font-semibold">{errors.price}</p>}
      </div>
      <div role="group" aria-label={t('prices.store')} className="flex flex-wrap gap-2">
        {PRICE_STORES.map((s) => (
          <PillButton key={s} variant={s === store ? 'primary' : 'surface'} aria-pressed={s === store} className="py-2" onClick={() => setStore(s)}>
            {storeName(s)}
          </PillButton>
        ))}
      </div>
      <div>
        <label htmlFor={`${ids}-day`} className="mb-2 block text-sm font-medium">{t('prices.day')}</label>
        <input
          id={`${ids}-day`} type="date" className={INPUT_CLASS} value={day} max={today}
          aria-invalid={!!errors.day} aria-describedby={errors.day ? `${ids}-day-e` : undefined}
          onChange={(e) => setDay(e.currentTarget.value)}
        />
        {errors.day && <p id={`${ids}-day-e`} className="mt-2 px-5 text-sm font-semibold">{errors.day}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ActionPill type="submit" tone="primary" icon={<ACTION_ICONS.save />}>{t('common.save')}</ActionPill>
        <PillButton variant="text" onClick={onCancel}>{t('common.cancel')}</PillButton>
      </div>
    </form>
  );
}
