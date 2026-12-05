# Review of work merged since 890fe14 (2026-12-05 to 2026-12-06)

Method: read the code, ran scripts over the generated data, ran tests. FEATURES.md was not trusted.
Scope: 74 commits, 325 files. Depth was uneven (see "Not covered").

## Fixed (3 defects, 1 test gap, 1 DRY), each with a test first

1. Ended places shown as checked eateries in Where to get it.
   `src/ui/WhereToGet.tsx:97` passed all of `placeData.places` to `whereToGet`, bypassing `runningPlaces`
   (Nearby and the heatmap both filter). A venue with a source-stated `endsOn` in the past could be listed.
   Fix: `whereToGet` takes `today` in `checkedSource` and drops ended venues
   (`packages/core/src/places/whereToGet.ts`). Test: `whereToGet.test.ts` "leaves out a checked venue whose source-stated end date has passed".
2. CC BY attribution missing on the Where to get it census group. The group heading said "Council census 2024"
   but never named City of Melbourne (Nearby does, via `register.credit`). Added the existing key
   `register.credit` under the heading (`src/ui/WhereToGet.tsx` RegisterGroup). Test: `WhereToGet.test.tsx` first census test.
3. No end-to-end privacy test for `placeNotes` (the existing NearbyRelief test used a Host that never touched storage, so
   "keeps nothing in storage" was vacuous). Added `src/ui/placeNotesPrivacy.test.tsx`: drives the real App to a relief row, adds and
   removes a note; asserts only the profile key is written, nothing in sessionStorage/cookie/title/URL, no fetch/XHR/beacon, no console output.
   Result: no leak found.
4. DRY: `FoodAccessHeatmap.tsx` rebuilt the same three-licence filter for the CSV header; now reuses `licences`.

## Checked and fine

- i18n: all 13 languages cover every `en` key (core test), placeholders match, plural forms valid; only 0 to 3 identical-to-English
  values per language. No physical left/right classes in added lines (only `pl-5` list indents in older PolicyView/BenchmarkRows/RecipePage, pre-existing).
  hardcodedEnglish test passes the scan (PolicyView and FoodSafetyView exempt by design).
- Data: 752 checked places, no duplicate ids, no duplicate name+address, every place has a source. 1154 register rows: unique ids, no
  name+address duplicates, none duplicates a checked place or any Overture place (re-ran the build script's own `dedupeAgainst`).
  Every jpg has exactly one credit (existing photos test). `abs-erp`, `abs-seifa`, `clue-register`, `vicmap-lga` entries exist in `dataLicences.ts`
  and are shown on the heatmap, Data and policy and Nearby bulk pages. CPI source line shown on My prices.
- Wikibooks/Wikipedia CC BY-SA recipes carry a `credit` line rendered by `RecipePage.tsx:106` (tests cover shakshuka, congee, jollof).
- Privacy: payday, prices, homeDishes, food, nearby each have a privacy test; payday covers `paydayLast`, prices covers `prices`.
  Only network code found in `src` is the existing bulk/gazetteer/backend fetchers.
- No-invented-numbers: payday rows say "sample estimates"; Home dishes cost says "(sample data)"; heatmap numbers are counts of
  checked places and ABS ERP/SEIFA with credits.
- Touch targets: PillButton has `min-h-11`; the raw buttons in LanguageSwitcher, SpeakButton, NearbyPlaceRow are 44px.

## Needs a product decision (not changed)

1. `src/ui/SpeakButton.tsx:66-70`: the toggle changes its accessible name (Read aloud / Stop) AND sets `aria-pressed`. Screen readers announce
   "Stop reading, pressed" (double state). Pick one: fixed name with `aria-pressed`, or changing name without it.
2. `src/ui/FoodAccessHeatmap.tsx:77,110,114`: `runningPlaces` uses the device's local date (`iso(now)`), Nearby and Where to get it use
   `melbourneToday()`. Differs for a person outside Melbourne's time zone around midnight.
3. CSV header in `FoodAccessHeatmap.tsx:108-113` is English only. A file for councils, so probably intended; confirm. Includes the English
   licence text.
4. `src/content/dataLicences.ts:60` `DATA_LICENCES` is only used by tests (dead export outside tests).
5. `needFill` and `heatFill` (`FoodAccessHeatmap.tsx:47,63`) are near duplicates (same colour-mix with a different ramp); fine unless the ramps should merge.
6. Register staleness hides the tier 12 months after `REGISTER_FETCHED` (2026-12-06), i.e. on 2027-12-06, though the data are the 2024 census.
   Decide if age should count from the census year instead.
7. Contrast of heat ramp fills on all nine themes is not asserted by a test (map labels sit on `--bg` pills, so text is safe;
   the colour steps themselves are the only cue besides the printed numbers and ranked list).

## Not covered

Line-by-line review of the recipe nutrition and AFCD rows (10 rows per cravings batch), the 13 machine drafts' translation quality,
and visual checks on the nine themes (no browser run). Photos and credits were checked only by the existing tests' invariants.
