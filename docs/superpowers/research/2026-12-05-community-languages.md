# Community languages for Culinerity (2026-12-05)

Research only. No app code changed. All sources checked 2026-12-05 (Australia/Melbourne).

## 1. Top 15 languages other than English, Greater Melbourne

Source: ABS 2021 Census, table G13 "Language used at home by proficiency in spoken English by sex", Greater Capital City Statistical Area 2GMEL (Greater Melbourne), persons. Read from the ABS Data API (`data.api.abs.gov.au`, dataflow `ABS,C21_G13_SA2`, prepared 2026-12-04), cross-checked against ABS QuickStats `https://www.abs.gov.au/census/find-census-data/quickstats/2021/2GMEL` (top 5 identical). Licence: ABS content is CC BY 4.0 (per ABS copyright page link; the QuickStats page itself shows only a link, so confirm wording before publishing in-app). Base: total persons 4,917,750. English only 3,003,007 (61.1%); other languages total 1,678,483 (34.1%); not stated 236,253.

| # | Language | Persons | % of Greater Melbourne |
| - | --- | ---: | ---: |
| 1 | Mandarin | 212,680 | 4.32 |
| 2 | Vietnamese | 115,314 | 2.34 |
| 3 | Greek | 103,658 | 2.11 |
| 4 | Punjabi | 97,684 | 1.99 |
| 5 | Arabic | 87,689 | 1.78 |
| 6 | Italian | 83,637 | 1.70 |
| 7 | Cantonese | 80,584 | 1.64 |
| 8 | Hindi | 64,259 | 1.31 |
| 9 | Sinhalese | 47,504 | 0.97 |
| 10 | Spanish | 40,412 | 0.82 |
| 11 | Urdu | 36,329 | 0.74 |
| 12 | Turkish | 33,290 | 0.68 |
| 13 | Tamil | 32,725 | 0.67 |
| 14 | Macedonian | 27,792 | 0.57 |
| 15 | Tagalog | 25,758 | 0.52 |

Percentages are computed here (count / 4,917,750), not read from ABS, except where QuickStats prints one decimal.

Caveats:
- G13 lists only 47 language codes. 237,737 people (4.8%) are in "Other". Smaller, often newer communities (for example Dari, Hazaragi, Karen, Somali, Assyrian, Dinka) cannot be ranked from this table. A full-detail ABS DataPack or TableBuilder pull is needed before ruling any of them out.
- Group rows were skipped as languages: Indo-Aryan total 315,274, Chinese total 308,579, SE Asian Austronesian total 73,529. Filipino (20,404) is separate from Tagalog (25,758).
- Counts are home language, not need for food help. No Melbourne food-insecurity-by-language figure was found; do not read these as demand.
- The Victorian Government has no fixed public "priority language" list. Its guidance says to choose languages by research and consultation with the target audience (vic.gov.au, Using translation services / Planning for translations). Not used for ranking.

## 2. Script, direction and Noto font coverage

Fonts must be bundled locally (self-hosted files, no Google Fonts request). Noto fonts on Google Fonts are SIL Open Font License 1.1 (`license: "OFL"` in each family's METADATA.pb, and an `OFL.txt` in each folder of github.com/google/fonts `ofl/`, checked 2026-12-05). Keep each OFL.txt with the bundled font.

| Language | Script | Direction | Noto family (Google Fonts, OFL) | Notes |
| --- | --- | --- | --- | --- |
| Mandarin | Han, Simplified | LTR | Noto Sans SC | Variable TTF is 17.8 MB (GitHub listing). Must subset to the UI strings or use a static subset; do not ship whole. |
| Cantonese | Han, Traditional (Hong Kong usage) | LTR | Noto Sans TC (or HK) | Same size problem; subset. |
| Vietnamese | Latin with stacked diacritics | LTR | Noto Sans | Needs the Vietnamese subset. |
| Greek | Greek | LTR | Noto Sans | Greek subset in the same family. |
| Italian, Spanish, Turkish, Macedonian (Cyrillic), Tagalog | Latin / Cyrillic | LTR | Noto Sans | Covered. |
| Punjabi | Gurmukhi | LTR | Noto Sans Gurmukhi | Shahmukhi (Pakistan) is Arabic script, RTL; ABS does not separate them. Ask the reviewer which. |
| Arabic | Arabic | RTL | Noto Sans Arabic (844 KB variable TTF) | Needs `dir="rtl"`, logical CSS properties, and mirrored icons. |
| Urdu | Arabic (Nastaliq) | RTL | Noto Nastaliq Urdu (690 KB) | Tall line height needed. |
| Hindi | Devanagari | LTR | Noto Sans Devanagari | Covered. |
| Sinhalese | Sinhala | LTR | Noto Sans Sinhala | Covered. |
| Tamil | Tamil | LTR | Noto Sans Tamil | Covered. |

All families above exist in google/fonts `ofl/` (verified by directory listing; Noto Sans Greek is not a separate family, Greek is inside Noto Sans). Rendering was not tested in the app.

## 3. Australian government translations of food safety text

Search found these; I could not open the Health Translations pages by script (HTTP 404/301 to a plain request), so **language lists below come from search-result summaries and are unverified**. Re-read each page by hand before relying on it.

| Resource | Publisher | Languages reported | Licence status |
| --- | --- | --- | --- |
| Food safety rules A4 poster (VIC) | Victorian Dept of Health, via healthtranslations.vic.gov.au | Arabic, Chinese (Simplified), Dari, Farsi, Hindi, Korean, Nepali | Not verified (page unreadable). Assume (c) State of Victoria until confirmed. |
| Your guide to food safety | same | Arabic, Chinese (Simplified, Traditional), Hindi, Vietnamese | Not verified |
| Food poisoning and how to prevent it (VIC) | same | Greek, Italian, Khmer, Serbian | Not verified |
| Allergens and intolerances factsheets for food businesses (translated) | health.vic.gov.au | Arabic, Chinese (Simplified), Vietnamese | Not verified |
| FSANZ website material | FSANZ | English; no translated set found | CC BY 4.0 AU, attribution "(c) Food Standards Australia New Zealand", excludes logo and third-party material. Page does not mention translations. |
| vic.gov.au content | State Government of Victoria | n/a | CC BY 4.0 International, attribution "(c) Copyright State Government of Victoria", excludes images, branding, third-party content. Translations not addressed. |
| Better Health Channel | Victorian Dept of Health | not checked | Copyright page returned 404; not determined. |
| Foodbank | not checked | not found | Not found. Foodbank lists are already barred from copying by the research README. |

Recommendation: do not copy any of these. Link out to the official page in the matching language, and ask the Department of Health (Health Translations) in writing whether short excerpts may be reused. Where reuse is allowed, store only a link, title, licence, and checked date.

## 4. Recommended launch set and plan

Selection logic: highest home-language counts (section 1), plus official Victorian food safety translations existing for the language (section 3, unverified), plus feasibility of fonts (section 2). Food-insecurity demand by language is not sourced, so the set is a starting point for community consultation.

Launch set (7):
1. Simplified Chinese (Mandarin), 212,680, official translations reported. Subset font.
2. Vietnamese, 115,314, official translations reported.
3. Arabic, 87,689, RTL, official translations reported. First RTL test.
4. Punjabi (Gurmukhi), 97,684. No official food safety translation found; script question (Gurmukhi vs Shahmukhi).
5. Greek, 103,658, official translation of food poisoning sheet reported.
6. Hindi, 64,259, official translations reported.
7. Cantonese (Traditional), 80,584, shares font work with 1.

Second wave: Italian, Sinhalese, Spanish, Urdu (RTL, Nastaliq), Turkish, Tamil. Also pull the full ABS DataPack to see whether Dari, Karen, Somali or others belong ahead of these.

Labelling plan:
- Victorian Government policy currently advises against automated translation tools and says machine-translated content should be checked by a NAATI-credentialed translator (vic.gov.au, Victorian Government policies and standards). So machine text is a stopgap and must be visibly labelled.
- Every non-English string carries a status: `draft` (machine, not reviewed), `reviewed` (signed off), plus reviewer name or organisation, date, and language variant. Store this in the string catalogue, not in code logic.
- Any `draft` language shows a banner in that language and in English: "Draft, not yet checked by a speaker." The label stays until a named community reviewer signs off. No language is marked reviewed by default.
- Safety-critical text (food safety, allergy, medical, helpline numbers, eligibility) stays English plus a link to the official translated page until reviewed. Phone numbers and place names never pass through machine translation.
  - **Changed 2026-12-08, at the user's request:** this wording is now also shown as a machine draft, not reviewed by any speaker (place details, recipe steps, food safety, help lines, pantry dates, What if sums, policy page, accessibility statement). What is still held to: food safety lines, help lines, pantry date warnings, recipe food-safety notes and temperature steps and the What if notice show the English together with the translation; other translated sections say they are drafts and have an "English" button; food safety keeps the Health Translations link; phone numbers on screen come from the source data (a translation holds a `{phone}` place, or must copy the number exactly or it is not shown); place, area, publisher and licence names stay English. Review by a NAATI-credentialed translator is still open.
- Reviewer sign-off is per language and per release of the text; changed strings return to `draft`.
- Machine drafts must be produced offline by the maintainer, not by a runtime third-party call (the app makes no third-party requests).
- Fonts: self-host WOFF2 subsets with OFL.txt, `lang` and `dir` set per language, no runtime font requests. Test RTL and long-word wrapping with screenshots.

Open questions: licence of Health Translations material; which Punjabi script; which Chinese variants the reviewers want; a reviewer source (for example community health services), not yet contacted.
