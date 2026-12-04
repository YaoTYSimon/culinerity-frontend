import { useT } from '../i18n/I18nProvider';

/** The quiet food-setup notes under a swap or a recipe: kitchen fit, check the ingredients, certified meat. */
export interface FitNote {
  fit: 'fits' | 'check';
  kitchen: boolean;
  certifiedMeat: 'halal' | 'kosher' | null;
}

export function FoodFitNotes({ note }: { note: FitNote }) {
  const t = useT();
  return (
    <>
      {(note.kitchen || note.fit === 'check') && (
        <div className="mt-1.5 text-sm font-semibold">
          {note.kitchen && note.fit === 'check' && <p className="font-normal text-muted">{t('fit.yourFood')}</p>}
          {note.kitchen && <p>{t('fit.kitchen')}</p>}
          {note.fit === 'check' && <p>{t('fit.check')}</p>}
        </div>
      )}
      {note.certifiedMeat && <p className="mt-0.5 text-sm text-muted">{t(note.certifiedMeat === 'halal' ? 'fit.halal' : 'fit.kosher')}</p>}
    </>
  );
}
