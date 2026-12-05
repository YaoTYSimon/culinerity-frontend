import { describe, expect, it } from 'vitest';
import { MAX_PLACE_NOTES, addPlaceNote, clearPlaceNotes, isPlaceNote, latestNoteFor, removePlaceNote, restorePlaceNote, sanitizePlaceNotes, type PlaceNote } from './notes';

const note = (over: Partial<PlaceNote> = {}): PlaceNote => ({ id: 'n1', placeId: 'p1', kind: 'empty', day: '2026-12-01', ...over });
const TODAY = '2026-12-05';

describe('place notes (device only)', () => {
  it('accepts only the fixed kinds, a real day and ids', () => {
    expect(isPlaceNote(note())).toBe(true);
    for (const k of ['empty', 'fresh', 'closed']) expect(isPlaceNote(note({ kind: k as never }))).toBe(true);
    expect(isPlaceNote(note({ kind: 'free text' as never }))).toBe(false);
    expect(isPlaceNote(note({ day: '2026-02-30' }))).toBe(false);
    expect(isPlaceNote(note({ id: '' }))).toBe(false);
    expect(isPlaceNote(note({ placeId: '' }))).toBe(false);
    expect(isPlaceNote(null)).toBe(false);
  });
  it('adds, refuses a future day and a repeated id', () => {
    const a = addPlaceNote(undefined, note(), TODAY);
    expect(a).toHaveLength(1);
    expect(addPlaceNote(a, note(), TODAY)).toEqual(a);
    expect(addPlaceNote(a, note({ id: 'n2', day: '2026-12-06' }), TODAY)).toEqual(a);
  });
  it('removes and restores', () => {
    const a = addPlaceNote(undefined, note(), TODAY);
    const r = removePlaceNote(a, 'n1');
    expect(r.entries).toEqual([]);
    expect(restorePlaceNote(r.entries, r.removed!)).toEqual(a);
    expect(removePlaceNote(a, 'nope').removed).toBeUndefined();
  });
  it('latestNoteFor picks the newest day for that place only', () => {
    let l = addPlaceNote(undefined, note({ id: 'a', day: '2026-11-01' }), TODAY);
    l = addPlaceNote(l, note({ id: 'b', day: '2026-12-02', kind: 'fresh' }), TODAY);
    l = addPlaceNote(l, note({ id: 'c', placeId: 'other', day: '2026-12-04' }), TODAY);
    expect(latestNoteFor(l, 'p1')?.id).toBe('b');
    expect(latestNoteFor(l, 'zzz')).toBeUndefined();
    expect(latestNoteFor(undefined, 'p1')).toBeUndefined();
  });
  it('sanitises stored junk and caps the list at the newest', () => {
    const junk = [note({ id: 'x' }), { id: 'y' }, 5, note({ id: 'x' })];
    expect(sanitizePlaceNotes(junk)).toHaveLength(1);
    const many = Array.from({ length: MAX_PLACE_NOTES + 5 }, (_, i) => note({ id: `i${i}`, day: '2026-12-01' }));
    expect(sanitizePlaceNotes(many)).toHaveLength(MAX_PLACE_NOTES);
  });
  it('clears everything', () => {
    expect(clearPlaceNotes()).toEqual([]);
  });
});
