/**
 * English for screens whose words are translated by the hash of the exact English (see `src/i18n/contentText.ts`):
 * long pages, safety and help lines, and sentences filled with numbers or names. Every export of this file is put
 * on the translators' list by `scripts/export-place-text.mjs --content`, so keep nothing here that must stay English
 * (publisher names, publication titles, licences, credits, addresses). `{name}` places are filled by the screen.
 */

export const POLICY_TEXT = {
  title: 'What we know about food insecurity.',
  intro: 'Published figures and their sources. Different surveys, so never added together.',
  howTitle: 'How many go without',
  howDefinition: 'Food insecurity: not enough food, or not sure of getting it, because of money.',
  foodbankCaption: 'Online household survey. Not comparable with the ABS measure.',
  absCaption: 'Household survey, 10-item module. Not comparable with Foodbank.',
  vphsCaption: 'Victorian Population Health Survey: ran out of food and could not afford more.',
  whoTitle: 'Who is most affected',
  whoFoodbank: 'Share of each group that were food insecure.',
  whoAbs: "Share of each group that were food insecure. Not the same question as Foodbank's.",
  studentsTitle: 'Students and young people',
  notMelbourne: 'Not Melbourne-specific.',
  areasTitle: 'Melbourne areas',
  areasIntro: 'A selection of areas, for illustration. This is not a ranking of Melbourne. Lower scores mean more disadvantage.',
  howToRead: 'How to read this',
  seifa: 'The ABS SEIFA Index of Relative Socio-economic Disadvantage (2021). These are ABS statistical areas (SA2), not suburbs. Decile 1 is the most disadvantaged tenth of Victoria. This measures disadvantage, not hunger.',
  accessTitle: 'Food access by council',
  helpsTitle: 'What helps (evidence)',
  thin: 'The evidence is thin.',
  noCosts: 'Cost per person: not found.',
  evidenceStrong: 'Evidence: Strong',
  evidenceModerate: 'Evidence: Moderate',
  evidenceMixed: 'Evidence: Mixed',
  evidenceWeak: 'Evidence: Weak',
  details: 'Details',
  source: 'Source: {publisher}',
  evidenceSources: 'Sources for this evidence',
  reliefTitle: 'Food relief',
  costTitle: 'Cost of living',
  sameAsBudget: 'Same figures as the budget page.',
  moreCost: 'More cost figures',
  aboutTitle: 'About this data',
  sources: 'Sources',
  showSources: 'Show all {n} sources',
  published: 'Published: {published}. Licence: {licence}. Accessed {date}.',
  placeCredits: 'Places data credits',
  caveats: 'Things to keep in mind',
  notFound: 'Not found',
  noNumber: 'No number is shown for these.',
  updated: 'Last updated {date}',
  general: 'General information, not advice. Nothing on this page uses your data.',
  earlier: 'Earlier: {value}, {period}.',
} as const;

export const A11Y_TEXT = {
  intro: 'We want Culinerity to work for everyone, and we check it as we build it. We have not had it tested by people who use assistive technology, so there will be gaps. We do not claim it meets any standard. We tested it against WCAG 2.2 AA and tell you below what that covered.',
  testedKeyboard: 'Keyboard only: tab order, a visible focus ring, Escape closing the Menu and the language list, focus returning to the button.',
  testedWidths: 'Screen widths of 390 px and 1280 px, and page zoom of 200% and 400% with no sideways scrolling.',
  testedColours: 'Text and control colours on all nine colour themes, by calculation (WCAG contrast ratios) and in the browser.',
  testedMotion: 'Reduced motion: no animation plays when the device asks for less.',
  testedNames: 'Names for buttons, the Nearby map, the food access map and the price lines, read from the browser accessibility tree.',
  testedLanguages: 'English, Arabic (right to left) and Vietnamese, on every Menu page.',
  testedTargets: 'Touch targets of at least 44 px.',
  notAssistive: 'We have not tested with people who use assistive technology, and we have not used a screen reader such as VoiceOver, NVDA or TalkBack on every page.',
  notDrafts: 'The translations are drafts. No fluent speaker has checked them yet, and layout was only checked in Arabic and Vietnamese.',
  notPrinting: 'Printing, high-contrast and forced-colour modes, and browsers other than Chrome.',
  notDevices: 'Other devices: we tested one desktop browser at phone and desktop widths, not real phones.',
  reportHow: 'Tell us which page, and what got in the way. Your email app opens with a message ready to send. Nothing about you is added.',
  reportNone: 'A way to report an accessibility problem is not set up yet. It will appear here when it is.',
} as const;

export const FOOD_SAFETY_TEXT = {
  title: 'Food safety at home',
  intro: 'Storing, cooking and reheating food at home. General information, not medical advice.',
  from: 'From: {titles}.',
  phones: 'Phone numbers',
  sources: 'Sources',
  sourcesAndDates: 'Sources and dates',
  sourcesIntro: 'Reviewed is the page date; read is when we read it.',
  reviewed: 'Reviewed {date}.',
  read: 'Read {date}.',
  nothingStored: 'This page stores nothing about you.',
} as const;

/** The help lines under Trade-offs and Food support. Numbers are filled by the screen, so they are never retyped. */
export const HELP_TEXT = {
  debt: 'National Debt Helpline, free financial counselling: {phone} (weekdays)',
  lifeline: 'If things feel heavy: Lifeline {phone}, any time. In danger, call {emergency}.',
  safeSteps: 'If you do not feel safe at home: Safe Steps, family violence support {phone}, any time. In danger, call {emergency}.',
  kids: 'If your child wants someone to talk to: Kids Helpline {phone}.',
  kidsParent: 'Kids Helpline, for children and young people: {phone}',
} as const;

/** The What if notice. */
export const WHATIF_NOTICE = 'General information, not financial advice. Simple sums on your numbers. Free help: National Debt Helpline 1800 007 007.';

export const KITCHEN_TEXT = {
  salt: 'salt',
  pepper: 'pepper',
  alreadyListed: 'Already on your list.',
  addedOne: 'Added 1 thing to your shopping list.',
  addedMany: 'Added {n} things to your shopping list.',
} as const;

export const SCORE_TEXT = {
  dial: 'Food security score {value} out of 100, {band}; 100 is secure, 0 is critical',
  noScore: 'No food security score yet; it is out of 100, where 100 is secure and 0 is critical',
  Critical: 'Critical',
  Struggling: 'Struggling',
  Strained: 'Strained',
  Steady: 'Steady',
  Secure: 'Secure',
} as const;

export const MISC_TEXT = {
  healthier: 'Healthier',
  lessHealthy: 'Less healthy',
  similar: 'Similar',
  noTraditionSwaps: 'We do not have swaps for {name} yet, but your food rules still apply.',
  otherStore: 'Other',
} as const;
