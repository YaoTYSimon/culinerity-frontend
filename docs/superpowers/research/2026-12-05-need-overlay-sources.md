# Need overlay sources (Food access view), checked 5 December 2026

## Ingested: ABS SEIFA 2021 IRSD by LGA

- Source: Australian Bureau of Statistics, Socio-Economic Indexes for Areas (SEIFA), 2021, dataflow `ABS_SEIFA2021_LGA` 1.1.0, Index of Relative Socio-economic Disadvantage (IRSD), measures `RWAD` (rank within Australia, decile) and `SCORE`. One request, about 72 kB, host data.api.abs.gov.au only. Real values for all 31 core councils, in `packages/core/src/map/seifa.generated.ts` (`npm run build:seifa`).
- Licence: ABS website and data content is CC BY 4.0 (https://www.abs.gov.au/website-privacy-copyright-and-disclaimer, read 5 December 2026). Recorded as `abs-seifa` in `src/content/dataLicences.ts`.
- 2021 LGA boundaries: Merri-bek is Moreland (code 25250) in this list. SEIFA 2021 deciles are Australia-wide; 1 is the most disadvantaged tenth.
- It describes areas, not people, and is general disadvantage, not food insecurity.
- Gap rule (no invented threshold): areas run from the most disadvantaged decile (1) to the least (10), and within a decile from the fewest checked places per 10,000 residents to the most. `GAP_RULE` and `rankGap` in `packages/core/src/map/access.ts`.

## Looked at, not ingested

- Victorian Population Health Survey (Department of Health, Victorian Agency for Health Information): asks about running out of food, sampled by LGA, but food-insecurity-by-LGA figures are not published as an open table that we found; the Victorian Government's 2024 inquiry submission shows a Victorian Food Stress Index by LGA labelled "unpublished (2022)". VAHI provides food insecurity data on request through its Data Request Hub (https://vahi.vic.gov.au/news/confronting-food-insecurity-through-targeted-data). No bundling licence found. Worth a request to VAHI.
- Foodbank Hunger Report: national and state figures, not LGA values.
- Not verified: the 2024 VPHS user guide terms. Do not ingest until an LGA table with a reuse licence is in hand.
