import { describe, expect, it } from 'vitest';
import { placeData } from './generated/places.generated';
import { listedOpenOn } from './openToday';

// 2026-12-07 is a Monday.
const MON = '2026-12-07';
const TUE = '2026-12-08';
const WED = '2026-12-09';
const THU = '2026-12-10';
const FRI = '2026-12-11';
const SAT = '2026-12-12';
const SUN = '2026-12-13';
const WEEK = [MON, TUE, WED, THU, FRI, SAT, SUN];
const days = (hours: string) => WEEK.map((d) => (listedOpenOn({ hours }, d) ? 'MTWTFSS'[WEEK.indexOf(d)] : '-')).join('');

describe('listedOpenOn: only what the recorded hours say', () => {
  it.each([
    ['Every Tuesday, 5pm arrival for a 5:30pm start', '-T-----'],
    ['Thursdays 1:30pm to 2:30pm and Saturdays 7:30am to 8:30am', '---T-S-'],
    ['Monday to Friday 10am to 2pm', 'MTWTF--'],
    ['Mondays to Wednesdays 1pm to 3pm, Fridays 10am to 2pm', 'MTW-F--'],
    ['Monday, Tuesday, Thursday and Friday 10am to 3pm', 'MT-TF--'],
    ['Monday to Friday 8:30am to 10:30am (breakfast); weekends and public holidays 9:00am to 10:30am', 'MTWTFSS'],
    ['Open 24 hours, 7 days; no appointment', 'MTWTFSS'],
    ['Pantry cabinet accessible 24 hours a day', 'MTWTFSS'],
    ['Monday, Wednesday, Thursday, Friday and Saturday 10am to 1pm, closed Tuesday and Sunday', 'M-WTFS-'],
    ['Open Monday, Tuesday and Thursday 10:30am to 3pm; closed Wednesday and Friday (phone outside these hours)', 'MT-T---'],
    // Days named only inside brackets, for a phone line or for booking, are not service days.
    ['Call 03 8873 5288 first (Monday to Friday 9am to 4pm); collect a voucher on Monday, Wednesday or Thursday 9:30am to 12:30pm', 'M-WT---'],
    ['Free takeaway hot meal Monday and Friday 12pm to 2pm. Phone line for food relief: Tuesday and Wednesday 9:30am to 3:30pm', 'M---F--'],
    ['Every Friday 12pm to 3pm. Book by phone on the Thursday before: 03 5962 2940', '----F--'],
    ['Tuesday to Thursday weekly 10am to 3pm. Hampers fortnightly by arrangement', '-TWT---'],
  ])('%s', (hours, expected) => expect(days(hours)).toBe(expected));

  it.each([
    'Second Wednesday of the month, 12:30pm to 2:30pm',
    'First and third Thursday of the month, 5:30pm',
    '2nd and 4th Wednesdays of the month, 12pm to 1:15pm',
    'Fortnightly on Wednesdays, 10:30am to 12pm',
    'Most Tuesday evenings 6pm to 7pm',
    'Wednesdays 12:30pm to 1:30pm during school terms',
    'School term only: Wednesdays from 8am. Sit down or takeaway',
    'Wednesdays and Thursdays 10am to 12pm, February to early December',
    'Tuesdays from 12 noon, February to mid December (except public holidays)',
    'Thursdays 12pm, free vegetarian lunch, on 26 November and 10 December 2026',
    'Mondays and Fridays (the Semester One brochure said 10am to 1pm; the Semester Two brochure gives no time)',
    'No opening times listed. The page says 24/7 access to food',
    'No walk-in hours are given: apply through the form on its website',
    'By appointment: call 9856 1500',
  ])('never assumes open: %s', (hours) => expect(days(hours)).toBe('-------'));

  it('reads the harder real sentences', () => {
    expect(days('Sundays 1pm to 2pm (the council directory adds: during school term)')).toBe('-------');
    expect(days('Phone line open every day 7:30am to 10:30am, walk-ins welcome in those hours')).toBe('MTWTFSS');
    expect(days('2nd Wednesday of the month, a free lunch. The program ends in December: the last lunch is Wednesday 9 December')).toBe('-------');
    expect(days('Wednesday 10:30am to 12pm (short questionnaire on the first visit)')).toBe('--W----');
  });

  it('leaves out the summer school holidays when the hours except them', () => {
    const hours = 'Mondays at 6:00pm, except public holidays and the summer school holidays';
    expect(listedOpenOn({ hours }, MON)).toBe(true);
    expect(listedOpenOn({ hours }, '2027-01-11')).toBe(false);
  });

  it('says no when no hours are recorded', () => expect(listedOpenOn({}, MON)).toBe(false));

  it('stops at an "until" date in the hours and at the place end date', () => {
    expect(listedOpenOn({ hours: 'Mondays at 6pm until 7 December 2026' }, MON)).toBe(true);
    expect(listedOpenOn({ hours: 'Mondays at 6pm until 30 November 2026' }, MON)).toBe(false);
    expect(listedOpenOn({ hours: 'Mondays at 6pm', endsOn: '2026-12-01' }, MON)).toBe(false);
  });

  describe('closure notices', () => {
    const hours = 'Monday to Friday 10am to 2pm';
    const on = (text: string, day: string, until = '2027-02-02') => listedOpenOn({ hours, notices: [{ text, until }] }, day);

    it('stays listed before a dated closure starts and not once it has', () => {
      const text = 'Closed from 18 December 2026 to 2 February 2027, per the flyer last updated 2 December 2026.';
      expect(on(text, MON)).toBe(true);
      expect(on(text, '2026-12-18')).toBe(false);
      expect(on(text, '2027-01-11')).toBe(false);
    });
    it('reads "closes at 1pm on", a weekday before the date and Christmas Eve', () => {
      expect(on('The office closes at 1pm on 22 December 2026 and reopens on 12 January 2027.', '2026-12-23')).toBe(false);
      expect(on('Closed from Wednesday 16 December 2026 to Monday 1 February 2027.', '2026-12-16')).toBe(false);
      expect(on('Closed from Christmas Eve until the third Monday in January (18 January 2027).', '2026-12-23')).toBe(true);
      expect(on('Closed from Christmas Eve until the third Monday in January (18 January 2027).', '2027-01-05')).toBe(false);
    });
    it('a break with no exact dates is never assumed open', () => {
      expect(on('Does not run in the school holidays, so expect a break over December and January. Its page gives no dates: check.', MON)).toBe(false);
      expect(on('Closed on public holidays and over Christmas and New Year. Its page gives no exact dates: call 03 9837 2985.', MON)).toBe(false);
      expect(on('LinC says most of its sites close in early December. No exact dates are given.', MON)).toBe(false);
    });
    it('a public holiday closure only affects public holidays', () => {
      const text = "Closed on public holidays, which include Christmas Day and New Year's Day. Its page gives no other Christmas dates.";
      expect(on(text, MON, '2027-12-31')).toBe(true);
      expect(on(text, '2027-01-26', '2027-12-31')).toBe(false);
    });
    it('an ended notice has no effect', () => {
      expect(on('Closed from 1 November 2026 to 30 November 2026.', MON, '2026-11-30')).toBe(true);
    });
    it('a notice about extra events changes nothing', () => {
      expect(on('Christmas Day, 25 December: a free special lunch, everyone welcome.', MON)).toBe(true);
      expect(on('The Friday program continues through December and January, while most other sites close.', MON)).toBe(true);
    });
  });

  describe('Christmas and New Year (24 December to 2 January)', () => {
    it('weekly hours are not enough', () => {
      expect(listedOpenOn({ hours: 'Monday to Friday 10am to 2pm' }, '2026-12-28')).toBe(false);
    });
    it('hours that cover every day or name public holidays still count', () => {
      expect(listedOpenOn({ hours: 'Open 24 hours, 7 days' }, '2026-12-25')).toBe(true);
      expect(listedOpenOn({ hours: 'Mondays at 5pm, including public holidays' }, '2026-12-28')).toBe(true);
    });
  });
});

describe('listedOpenOn: doubt means not open (review of 2026-12-07)', () => {
  const real = (id: string, day: string) => listedOpenOn(placeData.places.find((p) => p.id === id)!, day);

  it('a staffed seven day listing is not enough at Christmas and New Year', () => {
    for (const day of ['2026-12-25', '2026-12-28', '2027-01-02']) expect(real('eastern-food-rescue-daily-market-ringwood', day)).toBe(false);
    expect(real('eastern-food-rescue-daily-market-ringwood', '2026-12-12')).toBe(true);
    expect(real('eastern-food-rescue-street-pantry-ringwood', '2026-12-25')).toBe(true);
    expect(real('shm-dining-hall', '2026-12-25')).toBe(true);
  });

  it('weekly hours are not enough on any Victorian public holiday, moving ones included', () => {
    for (const day of ['2027-01-26', '2027-03-08', '2027-03-26', '2027-03-29', '2027-06-14', '2027-11-02']) {
      expect(listedOpenOn({ hours: 'Monday to Friday 10am to 2pm' }, day)).toBe(false);
    }
    expect(listedOpenOn({ hours: 'Mondays at 5pm, including public holidays' }, '2027-03-08')).toBe(true);
    expect(listedOpenOn({ hours: 'Open 7 days, closed public holidays' }, '2027-03-08')).toBe(false);
    expect(listedOpenOn({ hours: 'Monday to Friday 10am to 2pm' }, '2027-03-09')).toBe(true);
  });

  it('a phone line for a support worker is not opening hours', () => {
    for (const day of ['2026-12-07', '2026-12-11', '2027-01-18']) expect(real('ppcg-share-the-food-st-kilda', day)).toBe(false);
  });

  it('a day that only offers a cuppa is not a food day', () => {
    expect(real('olive-way-brunswick', '2026-12-10')).toBe(false);
    expect(real('olive-way-brunswick', '2026-12-08')).toBe(true);
    // January dates: the Knox holiday flyer has it closed until 13 January 2027.
    expect(real('salvation-army-ferntree-gully-mini-market', '2027-01-19')).toBe(false);
    expect(real('salvation-army-ferntree-gully-mini-market', '2027-01-20')).toBe(true);
    expect(real('cranbourne-food-truck', '2026-12-10')).toBe(true);
  });

  it('a Christmas break warning is a dated notice on the record, and means December and January are not shown as open', () => {
    // The 2026 closure list (read 2026-12-08) puts the last open Saturday on 12 December.
    expect(real('the-shak-mill-park', '2026-12-12')).toBe(true);
    expect(real('the-shak-mill-park', '2026-12-19')).toBe(false);
    expect(real('the-shak-mill-park', '2027-01-30')).toBe(false);
    expect(real('rbcares-the-well-rowville', '2026-12-08')).toBe(false);
    expect(real('rbcares-the-well-rowville', '2027-01-12')).toBe(false);
    expect(real('rbcares-the-well-rowville', '2027-02-09')).toBe(true);
    // Next summer too, after the notice has ended.
    expect(real('rbcares-the-well-rowville', '2027-12-14')).toBe(false);
    for (const id of ['the-shak-mill-park', 'rbcares-the-well-rowville']) {
      const p = placeData.places.find((x) => x.id === id)!;
      expect(p.notices).toHaveLength(1);
      expect(p.notices![0].text).toMatch(/Christmas/);
      expect(p.note).not.toMatch(/Christmas/);
    }
  });

  it('audit of 2026-12-08: not open where the source stops supporting it', () => {
    // City of Casey: not after a public holiday (Monday 8 March 2027 is Labour Day).
    expect(real('berwick-church-of-christ-food-pantry', '2027-03-09')).toBe(false);
    expect(real('berwick-church-of-christ-food-pantry', '2027-03-16')).toBe(true);
    // The church lists the pantry only to 31 December 2026.
    expect(real('manningham-uc-carenet-pantry-templestowe', '2026-12-31')).toBe(true);
    expect(real('manningham-uc-carenet-pantry-templestowe', '2027-01-04')).toBe(false);
    expect(real('manningham-uc-carenet-pantry-templestowe', '2027-02-08')).toBe(false);
    expect(real('drers-cockatoo-emergency-relief', '2027-01-14')).toBe(false);
  });
});
