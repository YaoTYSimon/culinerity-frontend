import type { Place, PlaceNotice } from './types';

/*
 * "Open today" from the recorded hours and notices only. Hours are the source's own words, so this reads them
 * cautiously: a day counts only when a plain clause names it. Anything that depends on something we do not hold
 * (the week of the month, school terms, a break with no dates, a public holiday) is never assumed open. False means "not shown as
 * open today", not "closed": the screen says to call first.
 */

const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAY = `(?:${DAY_NAMES.join('|')})s?`;
const DAY_LIST = new RegExp(`\\b(${DAY})((?:\\s*(?:,|and|or|to)\\s*${DAY})*)\\b`, 'g');
const DATE = new RegExp(`\\b(\\d{1,2}) (${MONTHS.join('|')})(?: (\\d{4}))?`, 'g');

/** Words that make a clause depend on something we cannot check. */
const CONDITIONAL = /\b(fortnightly|most|of the month|school terms?|term only|during|early|mid|last (?:lunch|meal))\b|\b(first|second|third|fourth|1st|2nd|3rd|4th)(?: and \w+)? (?:mon|tues|wednes|thurs|fri|satur|sun)day/;
/** Whole-text cases: no times at all, times taken from an old leaflet, or only certain dates. */
const NOT_LISTED = /^\s*no (opening times|walk-in hours)\b|\bbrochure\b|\bon \d{1,2} \w+ and \d{1,2} \w+|\([^)]*school term/;
const EVERY_DAY = /\b(24 hours|24\/7|7 days|seven days|every day|365 days)\b/;

/** Hours that say the place does not stop for holidays: round the clock, every day of the year, or naming them. */
const NEVER_STOPS = /\b(24 hours|24\/7|365 days|every day)\b|\b(including|weekends and) public holidays\b/;
const HOLIDAYS_OFF = /\b(closed|except|not)( on| for)?( weekends and)? public holidays\b/;
/** A note or notice that warns of a summer break without this year's dates. It holds every summer, after the notice ends too. */
const NOTED_BREAK = /expect a christmas break|closing in early december/;
/** A day with only a cup of tea on offer is not a food day. */
const CUPPA_ONLY = /[^;.]*\((?:coffee|tea|cuppa)(?![^)]*(?:lunch|meal|food))[^)]*\)|\bcuppa and chat \w+days[^,;.]*/g;

const weekday = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Every written date in `text`, as YYYY-MM-DD; a date with no year takes the year that puts it nearest `today`. */
function datesIn(text: string, today: string): string[] {
  const year = Number(today.slice(0, 4));
  return [...text.matchAll(DATE)].map(([, d, m, y]) => {
    const month = MONTHS.indexOf(m) + 1;
    const guess = Number(today.slice(5, 7)) - month > 6 ? year + 1 : month - Number(today.slice(5, 7)) > 6 ? year - 1 : year;
    return `${y ?? guess}-${String(month).padStart(2, '0')}-${d.padStart(2, '0')}`;
  });
}

const dayIndex = (word: string) => DAY_NAMES.indexOf(word.replace(/s$/, ''));

/** The weekdays a plain list names: "Monday, Tuesday and Friday", "Monday to Friday". */
function daysInList(list: string): number[] {
  const words = list.split(/(\s+to\s+|\s*,\s*|\s+and\s+|\s+or\s+)/);
  const out: number[] = [];
  for (let i = 0; i < words.length; i += 2) {
    const at = dayIndex(words[i]);
    if (words[i - 1]?.trim() === 'to') for (let d = (dayIndex(words[i - 2]) + 1) % 7; d !== at; d = (d + 1) % 7) out.push(d);
    out.push(at);
  }
  return out;
}

/** The weekdays the hours offer something on, from clauses with no condition. */
function listedDays(hours: string): Set<number> {
  const days = new Set<number>();
  // Brackets hold side remarks (phone lines, what another page says), never the only statement of the service days.
  const plain = hours.replace(CUPPA_ONLY, ' ').replace(/\([^()]*\)/g, ' ');
  for (const clause of plain.split(/(?<!\d)[.;]|[.;](?!\d)/)) {
    if (CONDITIONAL.test(clause) || /^\s*(phone line for|phone\s+\d+|book|closed)\b/.test(clause)) continue;
    const service = clause
      .replace(new RegExp(`\\bon the ${DAY} before\\b`, 'g'), ' ')
      .replace(new RegExp(`\\bclosed(?: on)? ${DAY}(?:\\s*(?:,|and|to)\\s*${DAY})*`, 'g'), ' ');
    if (EVERY_DAY.test(service)) return new Set([0, 1, 2, 3, 4, 5, 6]);
    if (/\bweekends?\b/.test(service)) days.add(5).add(6);
    if (/\bweekdays\b/.test(service)) [0, 1, 2, 3, 4].forEach((d) => days.add(d));
    for (const [list] of service.matchAll(DAY_LIST)) daysInList(list).forEach((d) => days.add(d));
  }
  return days;
}

const dayBefore = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const festiveSeason = (iso: string) => iso.slice(5) >= '12-24' || iso.slice(5) <= '01-02';
/**
 * Victorian public holidays outside the festive season: 26 January and 25 April each year, and the moving ones for
 * 2027 (the Friday before the AFL Grand Final is the expected date). Add each new year's moving dates here.
 */
const MOVING_HOLIDAYS = new Set(['2027-03-08', '2027-03-26', '2027-03-27', '2027-03-28', '2027-03-29', '2027-06-14', '2027-09-24', '2027-11-02']);
const publicHoliday = (iso: string) => iso.slice(5) === '01-26' || iso.slice(5) === '04-25' || MOVING_HOLIDAYS.has(iso);

/** True when an active notice may mean the place is shut on `today`. */
function shutBy(notice: PlaceNotice, today: string): boolean {
  if (notice.until < today) return false;
  const text = notice.text.toLowerCase().replace(/updated \d{1,2} \w+ \d{4}/g, '').replace(/christmas eve/g, '24 december');
  if (/continues through/.test(text)) return false;
  if (/(no (exact )?dates|expect a break|close in early)/.test(text) && !/which include/.test(text)) return true;
  const closing = /\bclose[sd]?\b/.exec(text);
  if (!closing) return false;
  if (/\bpublic holidays\b/.test(text.slice(closing.index, closing.index + 40))) return publicHoliday(today);
  const [from] = datesIn(text.slice(closing.index), today);
  return from === undefined || today >= from;
}

export function listedOpenOn(place: Pick<Place, 'hours' | 'notices' | 'endsOn' | 'note'>, today: string): boolean {
  const remarks = [place.note, ...(place.notices ?? []).map((n) => n.text)].join(' ').toLowerCase();
  if (!place.hours || (place.endsOn && place.endsOn < today)) return false;
  const hours = place.hours.toLowerCase();
  if (NOT_LISTED.test(hours) || (place.notices ?? []).some((n) => shutBy(n, today))) return false;
  if (['12', '01'].includes(today.slice(5, 7)) && NOTED_BREAK.test(remarks)) return false;
  const end = /\buntil (?!stock)/.exec(hours);
  if (end) {
    const last = datesIn(hours.slice(end.index), today).sort().at(-1);
    if (last && today > last) return false;
  }
  if (/summer school holidays/.test(hours) && (today.slice(5, 7) === '12' ? today.slice(8) > '18' : today.slice(5, 7) === '01')) return false;
  if ((festiveSeason(today) || publicHoliday(today)) && (!NEVER_STOPS.test(hours) || HOLIDAYS_OFF.test(hours))) return false;
  if (/\bnot after a public holiday\b/.test(hours) && publicHoliday(dayBefore(today))) return false;
  const days = listedDays(hours);
  return days.has(weekday(today));
}
