# Translation review process

How a speaker checks one of the 13 draft languages, and what a council or grant body can verify. Every language is a draft written offline by the maintainer. None is marked as checked.

## For the maintainer: make a sheet

1. `npm run export:translations` writes one CSV per language into `dist-review/` (git-ignored, never committed). Nothing is sent anywhere.
2. Give the reviewer one file, for example `dist-review/vi.csv`. Do not send the whole folder.

Columns: `key`, `priority`, `english`, `draft`, `reviewer_comment`, `status`. Rows marked `priority` come first: the check-in questions (`q.*`), and anything about food safety, allergens, raw food or medicine. Plural forms (split by `|`) and placeholders (`{name}`, `{n}`) are shown exactly as the app uses them.

## For the reviewer

You need to read the language well, and to have eaten and shopped in Australia or a similar place. Open the CSV in a spreadsheet as UTF-8.

1. Edit only the `draft` column. Where the draft is fine, leave it and set `status` to `ok`. Where you change it, set `changed`. Where you are not sure, set `unsure` and say why in `reviewer_comment`.
2. Never leave `draft` empty.
3. Keep every `{name}` and `{n}` exactly as written, and the `|` between plural forms. Move them within the sentence if your grammar needs it. Do not translate what is inside the braces.
4. Start with the `priority` rows. The check-in questions are scored, so each must ask the same thing as the English, not something stronger, softer or more personal. Food-safety and allergen lines must never read as less careful than the English.
5. Do not add advice the English does not give.

What to look at:

- Meaning first, then how natural it sounds to someone at home in that language. Stiff translated phrasing is a comment worth leaving.
- **Gendered forms.** The English "you" has no gender. Where your language marks gender in verbs, adjectives or "you", choose a neutral or plural form where one exists, and say in a comment where none does (Arabic, Hindi, Urdu, Punjabi, Spanish, Italian, Greek, Tamil, Sinhala).
- **Formal or informal.** Choose one register for the whole app and note it: the polite form is usual for health and money questions to a stranger (for example Turkish "siz", Hindi and Urdu "aap", Spanish "usted" or "tú" by your community's habit, Italian "Lei" or "tu"). Vietnamese and Greek need the same decision. Comment if the draft mixes registers.
- **Punjabi script.** The draft is Gurmukhi (Indian Punjab and most Australian Sikh communities). Shahmukhi (Arabic script, right to left, Pakistan) is a different written form. Say in a comment which script you read and write, and whether Gurmukhi is understood by your community. A Shahmukhi version would be a separate language entry, not an edit to this sheet.
- **Cantonese written style.** The draft is Traditional characters (Hong Kong usage) in written Cantonese. Say whether the draft reads as spoken Cantonese, as standard written Chinese, or a mix, and which your community expects on screen. Flag Mainland-only words or Simplified characters. Jyutping or romanisation is not wanted.
- **Chinese (Simplified), Urdu, Arabic.** Check numerals, punctuation and that right-to-left text reads correctly around numbers and Latin words.
- Names of foods: the app has a separate list of display names. Comment on any that you would not use at the shop.

Send the CSV back to the maintainer. A reviewer is asked for a role description only (for example "community translator"); no name, email or phone number is needed or recorded.

## For the maintainer: check the returned sheet

1. `node scripts/import-translation-review.mjs path/to/vi.csv` (the language comes from the file name; add `--lang vi` to override).
2. It checks the same keys, no empty text, placeholders unchanged, plural form counts, and prints a diff report with priority lines first. It never writes to the catalogue. Fix any ERRORS with the reviewer.
3. Apply accepted changes to the language file by hand and read the diff.
4. Only when the whole sheet has been reviewed, set in `packages/core/src/i18n/languages.ts` for that language: `reviewed: true`, `reviewedBy: 'community translator'` (a role, never a personal name or contact) and `reviewedOn: 'YYYY-MM-DD'`. The on-screen note changes from "Draft, not yet checked by a speaker" to "Checked by a speaker on DATE" only when both `reviewedBy` and `reviewedOn` are set. The tests fail if a language shows it before then.

## What a council or grant body can verify

- Today: no language is checked. The app says so on screen in each draft language and in English, and a test enforces it.
- The English check-in questions are the validated FIES wording and the domain questions; a test confirms the catalogue matches what the app scores.
- Every key in every language exists, no text is empty, placeholders and plural form counts are valid (tests in `packages/core/src/i18n/i18n.test.ts`).
- Anyone can run `npm run export:translations` and open the sheets to see exactly what is a draft. Anyone can run the check script on a returned sheet and read the diff.
- After a review, `languages.ts` records the date and a role. This shows that a speaker checked the language on that date. It does not show who they were, their accreditation, or that the text is professionally translated, and the app does not claim it. The review does not cover the pages that stay in English (food safety detail, official sources).
