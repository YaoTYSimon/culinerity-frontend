# Price groups on Nearby

Date: 2026-12-07. Branch `feature/price-tiers`.

## Ask
Cheap places and food support, mid-range, high-end and chains in different colours on the map and list, cheapest to dearest, with filters for price and diet (including halal and kosher), from generalised data.

## One group per place (`packages/core/src/places/priceGroup.ts`)
`priceGroupOf(place)` takes a checked, not-checked or census place and returns `{ group, evidence }`.
Order, cheapest first: `support`, `budget`, `chain`, `mid`, `high`, then `unknown`.

First rule that applies:
1. Food relief and community meals: `support`. A checked place that states free is `support` too.
2. A cafe, restaurant, takeaway or bakery whose name starts with a listed fast-food chain: `chain`. Whole words only, from the start of the name (`chains.ts`).
3. Printed menu prices (2 or more): `budget`, `mid` or `high` by the existing median rule. Evidence `menu`.
4. A price band the source states: that band. Evidence `page`.
5. Otherwise a generalised band, evidence `typical`, shown as "Typical, not checked":
   - takeaway: `budget`; cafe or restaurant: `mid`. Basis: the app's own median rule applied to all printed prices we read for that kind (takeaway $15, cafe or restaurant $21.15; a test recomputes it). Takeaway is borderline: venue by venue 18 are budget and 21 mid.
   - checked markets, grocers, co-ops: the typical band already in the record. Social supermarkets: that band too.
6. Anything else (not-checked supermarkets, greengrocers, butchers, fishmongers, delis, bakeries): `unknown`.

`high` only ever comes from printed or stated prices. A name never makes a place mid or high. Printed prices older than 12 months are dropped before grouping, so a hidden price is never called "From their menu".

## Colour, shape, word
Never colour alone. support: plus; budget: circle; chain: square; mid: triangle; high: star; unknown: bar. Each has a token `--price-<group>` (`light-dark()` pair in `src/index.css`) tested on all nine themes: 4.5:1 as text on bg and surface, 3:1 as a mark on every map tone.
The data tier is the drawing style: checked is filled, not checked is an outline, census is an outline with a centre dot.

## Sort
"Nearest" (default, today's order) or "Cheapest first". The three tier sections stay (what we know about a place matters more than its price), and each is sorted inside itself; food relief stays the first group of the not-checked list. Cheapest first limits the checked list to 10 km (else the closest five), so a free meal across town does not top the list.

## Filters
Price (multi-select of the six groups) replaces Cost. It includes typical bands, which rows label. Price now applies to all three tiers.
Diet matches (a) what the place's own page says, or (b) the word Halal, Kosher, Vegan or Vegetarian in the venue's name, labelled "Says halal in its name, not checked" and never merged with (a). "non halal" and the like do not count. Absent is never "no". The bundled Overture shards carry no source category finer than our kind, so no category evidence is used. Gluten free has page evidence only. A line says to ask the venue about certification.

## Privacy
Filters and sort live in memory only: no storage, no URL, no request. "Use my food rules" appears when My food has a matching rule, and copies it into the filter on the device.
