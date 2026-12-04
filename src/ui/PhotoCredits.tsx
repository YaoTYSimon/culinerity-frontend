import { PHOTO_CREDITS } from '../assets/photos';
import { useT } from '../i18n/I18nProvider';
import { CREDIT_LINK } from './creditLink';

const link = CREDIT_LINK;

/** Where a photo is hosted, read from its own source link so the credit never names the wrong site. */
function hostName(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host.endsWith('wikimedia.org')) return 'Wikimedia Commons';
  if (host.endsWith('pixabay.com')) return 'Pixabay';
  return host;
}

export function PhotoCredits() {
  const t = useT();
  return (
    <details className="mt-2">
      <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full focus-ring">{t('photo.credits', { n: PHOTO_CREDITS.length })}</summary>
      <p className="mt-1">{t('photo.from')}</p>
      <ul className="mt-2 grid gap-2">
        {PHOTO_CREDITS.map((c) => (
          <li key={c.itemId}>
            <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className={link} aria-label={t('photo.sourceAria', { title: c.title, host: hostName(c.sourceUrl) })}>{c.title}</a>
            {' '}{t('photo.by')} {c.creator}{', '}
            <a href={c.licenceUrl} target="_blank" rel="noopener noreferrer" className={link} aria-label={t('photo.licenceAria', { licence: c.licence, title: c.title })}>{c.licence}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
