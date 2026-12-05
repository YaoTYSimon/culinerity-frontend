# Food relief finder (2026-12-06)

Request: a map of community fridges, food banks and free meals with opening hours, whether ID or a referral is needed, and which dietary needs each place caters for. It goes back to the community fridge visit, and people could report "fridge is empty" or "fresh produce today".

## Audit: what Nearby already does

- **Places and map:** checked places of kind `food-relief` (114), `community-meal` (59) and others, with a Type filter ("Food relief", "Community meals"). The List | Map switch draws solid dots for checked places on the bundled outline, on the device, no tiles.
- **Hours:** `hours` is the source's own words; the row shows one short line, Details shows every pattern, "(check before you go)". Absent hours say "Hours not listed". Dated notices show while active.
- **Access:** `access` is `open` (Walk in), `referral` (Referral) or `membership` (Member), shown as an icon and one word, and filterable (Walk in, Referral or appointment).
- **ID wording:** only free text in the place `note` ("bring current ID"). No structured field, no icon.
- **Diet:** nothing structured. Free text only ("It lists vegetarian and halal options").
- **Community fridges:** no place has kind fridge, and no sourced fridge is in the data. Not added here (each needs its own source).
- **Visit notes:** none. "Meals that felt like home" logs meals by tradition, not places, so no natural link exists. Not linked.

## Built

1. **Diet (own page only).** Optional `diet: { tags, sourceId, checked }` on a checked place; tags are halal, vegetarian, vegan, gluten-free, kosher. The build script requires verification `primary`, the place's own source, a past checked date, and each tag's word in the source title or note (the operator's words). Never inferred from names. Absent means "not stated" and is never shown as "no". Multi-select Diet filter group (OR within, AND across groups); bulk and census tiers have no diet data so a Diet pick leaves them out. Details shows a round icon and one word per diet, captioned "Diet, from the place's own page (checked date)". When a Diet pill is on, one line says how few places say, from real counts. Populated: 8 places, from sources already recorded (no new fetching): six LIFE Community Kitchen sites (halal, vegetarian), Hare Krishna Albert Park meals (vegetarian), Repurpose and Serve South Morang (halal, the page says "on request"). Left out on purpose: Watsonia lunch ("most meals vegetarian"), Brunswick and Sri Guru Singh Sabha (council pages, not their own).
2. **ID needed.** Optional `idNeeded: { sourceId, checked }`, same rules (own primary source, the words "ID" or "identification" in the record). Shown on the row as a round icon and "ID needed". Populated: 3 places (BayCISS Hampton East, Combined Churches Caring Melton, CIS Cranbourne). Soft wording ("may be asked", "try to bring", "please bring the first time") was not turned into a requirement. Referral keeps its existing icon and word.
3. **Private visit notes, on device only.** On food relief, community meal, social supermarket and co-op rows, Details offers three fixed notes (Was empty, Fresh produce, Was closed), no free text, saved as `placeNotes` (id, place id, kind, local day) in the person's own profile, same pattern as prices. Newest 200 kept. Latest note shows on the row as a round icon, its words and the date. Remove with Undo. No request, no share, not in the URL or logs (`NearbyRelief.test.tsx`, `nearbyPrivacy.test.tsx`).

## Design note for the owner: a shared "fridge is empty" report

Not built. Shared reports need data to leave the device, which the privacy promise rules out today. A privacy-preserving version would need:

- **Consent:** off by default, a separate explicit opt-in per report, plain words on what is sent, and a way to turn it off. Nothing is sent from the existing private notes.
- **Minimal data:** place id, one of the fixed kinds and a coarse time bucket. No account, device id, IP retention, location or free text; no cookies; requests without referrer.
- **Aggregation:** show only "reported empty by several people recently", never one person's report, with a minimum count and an expiry (hours, not days), so one report cannot mislead or identify.
- **Moderation and abuse:** rate limits without identity (proof of work or batching), a way for operators to correct a place, takedown, and a decision on who is responsible for wrong "empty" reports that keep people away from food.
- **Decision needed:** a server that receives anything about a person is a change to the privacy policy and the `server` rule "receives no profile data". Owner to decide whether to proceed.

## Not done

No community-fridge places were added; no pages were fetched; no checks that the filter returns many places (few say, and the page says so).
