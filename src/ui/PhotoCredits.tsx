import { PHOTO_CREDITS } from '../assets/photos';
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
  return (
    <details className="mt-2">
      <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full focus-ring">Photo credits ({PHOTO_CREDITS.length})</summary>
      <p className="mt-1">Photographs from Wikimedia Commons and Pixabay.</p>
      <ul className="mt-2 grid gap-2">
        {PHOTO_CREDITS.map((c) => (
          <li key={c.itemId}>
            <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className={link} aria-label={`${c.title} on ${hostName(c.sourceUrl)} (opens in a new tab)`}>{c.title}</a>
            {' by '}{c.creator}{', '}
            <a href={c.licenceUrl} target="_blank" rel="noopener noreferrer" className={link} aria-label={`${c.licence} licence for ${c.title} (opens in a new tab)`}>{c.licence}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
