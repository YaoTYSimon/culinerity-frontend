import { useState } from 'react';
import { PLACE_NOTE_KINDS, addPlaceNote, latestNoteFor, removePlaceNote, restorePlaceNote, type DietTag, type PlaceNote, type PlaceNoteKind } from '@culinerity/core';
import { shortDate } from '../i18n/format';
import { keyOf, useT } from '../i18n/I18nProvider';
import { defaultId } from './AddSpend';
import { PillButton } from './PillButton';
import { DietGlyph, IdGlyph, NoteGlyph } from './placeIcons';

/** A small round surface disc that holds one glyph; the word beside it carries the meaning. */
const Disc = ({ children }: { children: React.ReactNode }) => (
  <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-surface">{children}</span>
);

/** "ID needed", as its own icon and word, only where the place's own page says so. */
export function IdNeeded() {
  const t = useT();
  return <span className="inline-flex items-center gap-1"><Disc><IdGlyph /></Disc>{t('place.idNeeded')}</span>;
}

/** The person's latest private note on this place: a round icon, what it said and the day. */
export function LatestNote({ note }: { note: PlaceNote }) {
  const t = useT();
  const kind = t(keyOf('place.note', note.kind));
  return (
    <p className="flex items-center gap-1.5 text-sm font-semibold">
      <Disc><NoteGlyph kind={note.kind} /></Disc>
      <span>{t('place.myNote', { kind, date: shortDate(note.day) })}</span>
    </p>
  );
}

/** What the place's own page says it caters for: a round icon and one word each. Nothing is shown when it says nothing. */
export function DietList({ tags, checked }: { tags: DietTag[]; checked: string }) {
  const t = useT();
  return (
    <div className="grid gap-1">
      <p className="text-sm font-semibold">
        {t('place.dietFrom')} <span className="font-normal text-muted">{t('place.dietChecked', { date: shortDate(checked) })}</span>
      </p>
      <ul aria-label={t('place.dietFrom')} className="flex flex-wrap gap-x-3 gap-y-1 font-semibold">
        {tags.map((d) => (
          <li key={d} className="inline-flex items-center gap-1.5"><Disc><DietGlyph diet={d} /></Disc>{t(keyOf('filter.diet', d))}</li>
        ))}
      </ul>
    </div>
  );
}

interface NoteProps {
  placeId: string;
  name: string;
  /** The person's whole list; kept on this device only. */
  notes: PlaceNote[];
  onChange: (next: PlaceNote[]) => void;
  today: string;
  newId?: () => string;
}

/** Three fixed private notes, no free text. Saved in the person's own profile on this device and never sent or shared. */
export function NoteControl({ placeId, name, notes, onChange, today, newId = defaultId }: NoteProps) {
  const t = useT();
  const [undo, setUndo] = useState<PlaceNote | null>(null);
  const latest = latestNoteFor(notes, placeId);
  const add = (kind: PlaceNoteKind) => {
    setUndo(null);
    onChange(addPlaceNote(notes, { id: newId(), placeId, kind, day: today }, today));
  };
  const remove = () => {
    if (!latest) return;
    const r = removePlaceNote(notes, latest.id);
    setUndo(r.removed ?? null);
    onChange(r.entries);
  };
  return (
    <div className="grid justify-items-start gap-2">
      <p className="font-semibold">{t('place.noteHeading')} <span className="font-normal text-muted">{t('place.noteDevice')}</span></p>
      <div role="group" aria-label={t('place.noteHeading')} className="flex flex-wrap gap-2">
        {PLACE_NOTE_KINDS.map((k) => (
          <PillButton key={k} variant="surface" onClick={() => add(k)} className="text-sm">
            <span className="me-2 inline-flex"><NoteGlyph kind={k} /></span>{t(keyOf('place.note', k))}
          </PillButton>
        ))}
      </div>
      {latest && <PillButton variant="text" aria-label={t('place.noteRemove', { name })} onClick={remove}>{t('common.remove')}</PillButton>}
      {undo && (
        <p role="status" className="flex items-center gap-2">
          {t('place.noteRemoved')}
          <PillButton variant="text" onClick={() => { onChange(restorePlaceNote(notes, undo)); setUndo(null); }}>{t('common.undo')}</PillButton>
        </p>
      )}
    </div>
  );
}
