import { isDay } from '../prices/entries';

/*
 * A private note about a place the person visited, kept only in their own profile on this device. It is not a report:
 * it is never sent, shared or counted. Three fixed kinds, no free text, so nothing personal can be typed into it.
 */
export const PLACE_NOTE_KINDS = ['empty', 'fresh', 'closed'] as const;
export type PlaceNoteKind = (typeof PLACE_NOTE_KINDS)[number];

export interface PlaceNote {
  id: string;
  /** The id of a checked place. */
  placeId: string;
  kind: PlaceNoteKind;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
}

export const MAX_PLACE_NOTES = 200;

export function isPlaceNote(x: unknown): x is PlaceNote {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === 'string' && e.id !== '' && typeof e.placeId === 'string' && e.placeId !== '' &&
    (PLACE_NOTE_KINDS as readonly unknown[]).includes(e.kind) && isDay(e.day)
  );
}

const clean = (n: PlaceNote): PlaceNote => ({ id: n.id, placeId: n.placeId, kind: n.kind, day: n.day });

/** Oldest day first (stable), then keep the newest `MAX_PLACE_NOTES`. */
const cap = (list: PlaceNote[]): PlaceNote[] =>
  list.map((n, i) => ({ n, i })).sort((a, b) => a.n.day.localeCompare(b.n.day) || a.i - b.i).map((x) => x.n).slice(-MAX_PLACE_NOTES);

/** `today` is a local YYYY-MM-DD; a note dated after it is refused, as is anything invalid or a repeated id. */
export function addPlaceNote(list: PlaceNote[] | undefined, note: PlaceNote, today: string): PlaceNote[] {
  const notes = list ?? [];
  if (!isPlaceNote(note) || note.day > today || notes.some((n) => n.id === note.id)) return notes;
  return cap([...notes, clean(note)]);
}

export function removePlaceNote(list: PlaceNote[] | undefined, id: string): { entries: PlaceNote[]; removed?: PlaceNote } {
  const notes = list ?? [];
  const removed = notes.find((n) => n.id === id);
  return removed ? { entries: notes.filter((n) => n.id !== id), removed } : { entries: notes };
}

export function restorePlaceNote(list: PlaceNote[] | undefined, note: PlaceNote): PlaceNote[] {
  const notes = list ?? [];
  if (!isPlaceNote(note) || notes.some((n) => n.id === note.id)) return notes;
  return cap([...notes, clean(note)]);
}

export const clearPlaceNotes = (): PlaceNote[] => [];

/** The person's newest note for one place (the later entry wins on the same day). */
export function latestNoteFor(list: PlaceNote[] | undefined, placeId: string): PlaceNote | undefined {
  let best: PlaceNote | undefined;
  for (const n of list ?? []) if (n.placeId === placeId && (!best || n.day >= best.day)) best = n;
  return best;
}

/** Drop invalid and repeated-id entries (first wins), keep the newest `MAX_PLACE_NOTES`. */
export function sanitizePlaceNotes(list: unknown[]): PlaceNote[] {
  const seen = new Set<string>();
  return cap(list.filter(isPlaceNote).filter((n) => !seen.has(n.id) && !!seen.add(n.id)).map(clean));
}
