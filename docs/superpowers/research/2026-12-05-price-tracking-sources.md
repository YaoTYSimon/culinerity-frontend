# Price tracking sources (checked 2026-12-05)

Question: what real, licensable price data can sit beside a person's own price log for Coles, Woolworths, Aldi, IGA and independents, with no live retailer feed?

Ground rules held: no scraping of retailer sites or apps, no delivery marketplaces, no invented prices, nothing sent from the person's device. Two public APIs were queried with a handful of small requests each (under 1 MB in total, default curl user agent, no crawling; neither returned 403 or 429).

## (a) ABS Consumer Price Index, food and non-alcoholic beverages: used

- Publisher: Australian Bureau of Statistics. Monthly Consumer Price Index, dataflow `ABS,CPI,2.0.0` on the ABS Data API (SDMX).
- Series (Melbourne): `MEASURE 3` (percentage change from previous year), `INDEX 20001` (Food and non-alcoholic beverages), `TSEST 10` (original), `REGION 2` (Melbourne), `FREQ M`. Series key `3.20001.10.2.M`. The eight-capital-cities average is the same key with `REGION 50`.
- Request: `https://data.api.abs.gov.au/rest/data/ABS,CPI,2.0.0/3.20001.10.2.M?lastNObservations=25` with `Accept: application/vnd.sdmx.data+csv`. About 1 KB per series. The structure (codelists above) came from `/rest/datastructure/ABS/CPI?references=children`.
- Coverage returned: monthly annual change, April 2025 to October 2026 (19 points; the annual-change series starts when the complete monthly CPI began). Latest: Melbourne 3.1% (October 2026), Australia 3.5%. Cross-check: August 2026 reads 2.7% (Melbourne) and 3.0% (Australia), the same figures already in the benchmark dataset (`b-cpi-food-melbourne`, `b-cpi-food-australia`).
- Licence: ABS website content is Creative Commons Attribution 4.0 International (`https://www.abs.gov.au/website-privacy-copyright-and-disclaimer`, re-read 2026-12-05). Attribution is shown in the app.
- Checked date: 2026-12-05. Built by hand with `npm run build:cpi` (`scripts/build-cpi.mjs`); only the small output `packages/core/src/prices/generated/cpi.generated.ts` is committed.
- Caveats: this is the price change of a whole food group across a city, not the price of any item or store. The dataflow carries an ABS `NonProductionDataflow` annotation, so the series id or version may change; the script fails loudly rather than guessing.

## (b) Open Prices by Open Food Facts (prices.openfoodfacts.org): left out

Queries (all read-only `GET`, `size` 1 to 5):

- `/api/v1/prices?size=5&currency=AUD&order_by=-date` returned `total: 98`. So the whole database holds 98 prices in Australian dollars.
- `/api/v1/locations?size=5&osm_address_country_code=AU` returned `total: 58` Australian locations (for example Coles, Woolworths, Aldi, 7-Eleven in several cities).
- The sample rows are real receipt-style entries (for example Coles and Aldi in Altona and Werribee on 2026-12-04), but 98 prices across all of Australia is a handful of products, not a basket. The `location_osm_address_city=Melbourne` filter did not narrow the result (same total of 98), so a Melbourne-only count was not established.
- Licence: the Open Prices server code is AGPL-3.0. The data licence of the prices dataset itself could not be confirmed from its own pages (the `/about`, docs and wiki pages returned no licence text). Open Food Facts' terms of use state the Open Database Licence (ODbL) with a Database Contents Licence for the main product database; if Open Prices follows that, ODbL share-alike applies to a derived database. This repository already declines ODbL data for that reason (OpenStreetMap, see the Places section of the README).

Decision: not ingested. Coverage is not real for Melbourne grocery shopping (98 prices nationally, uneven, mostly single products at a few stores), and the licence is unconfirmed and probably share-alike. Revisit if the dataset grows and a clear licence statement for prices is found. Nothing from Open Prices is bundled or fetched at run time.

## What the tracker therefore holds

- Real and sourced: the ABS food CPI trend (Melbourne and national annual change, CC BY 4.0, checked 2026-12-05).
- Entered by the person, on their device only: item, price, store and date. Cheapest store, latest price and basket total are computed only from those entries. They are labelled "your entries, not live prices".
- Not present: any retailer price, shelf price, special or live feed.
