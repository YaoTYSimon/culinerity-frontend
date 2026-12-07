# Open data refresh: Overture, registers and council datasets

Checked 2026-12-08. Official sources only. No OpenStreetMap, Nominatim or Foursquare-derived data, no keys, forms or sign-ups. Raw downloads stayed outside the repo.

## 1. Are the current sources still the newest?

| Source | In use | Newest published | Action |
|---|---|---|---|
| Overture Places | 2026-11-18.0 | 2026-11-18.0 (S3 release listing and `stac.overturemaps.org/catalog.json`, `latest`). The release calendar gives 2026-12-16.0 as the next | none; the bulk tier was not rebuilt |
| Liquor licences by location (CC BY 4.0) | 30 September 2026 | 30 September 2026 (DataVic resources and `www.vic.gov.au/victorian-liquor-licences-location`) | none |
| City of Melbourne CLUE seats and establishments (CC BY 4.0) | census 2024 | census 2024 | none for the year |

Foursquare in the shipped Overture shards: `npm run check:places-bulk` passes (19,418 places, 1,339 shards) and a text search of every shard for "foursquare" finds nothing. Check the exclusion again when 2026-12-16.0 is built.

## 2. New datasets looked at

Searched DataVic and data.gov.au (food premises, food business, food registration, Food Act, trading permits, and the dataset titles of Victorian councils that publish there), and the Casey, City of Melbourne and Ballarat open data portals. Guessed portal addresses for other councils did not resolve, which does not show those councils publish nothing elsewhere.

**No council or state register of food businesses was found, and nothing new outside the City of Melbourne qualifies.**

| Dataset | Licence as shown | Decision |
|---|---|---|
| City of Melbourne, `business-establishments-with-address-and-industry-classification` | "CC BY", https://creativecommons.org/licenses/by/4.0/legalcode | ingested in part (below). Evaluated on 2026-12-02 and left unused then |
| City of Casey, Emergency Food Relief Groups (25 rows) | `data.casey.vic.gov.au` metadata says "CC BY 3"; DataVic and data.gov.au say "other-open" | not ingested. Rejected earlier because the publisher's own page states no licence. For the owner to settle |
| City of Greater Geelong, Meals on Wheels | CC BY 3.0 AU | not a place a person can walk in to |
| City of Greater Geelong retail zones; Manningham shopping centres | CC BY 3.0 AU | areas and centres, not food businesses |
| Ballarat community food activities, corner shops | CC BY 3.0 AU | outside the app's box |

## 3. What was ingested

Dataset: City of Melbourne CLUE business establishments, census year 2024, read 2026-12-08 through the council API. Same tier, label ("Council census 2024, may have closed") and build script as the seats register. City of Melbourne only.

Kept ANZSIC classes: takeaway food services, supermarket and grocery stores, fruit and vegetable retailing, non-factory bakery manufacturing. Left out: cafes and restaurants (the seats register has them), fresh meat, fish and poultry (about 40 new places, but one class covers butchers and fishmongers, so no honest kind) and other specialised food retailing (chocolate, tea, lollies).

| Step | Rows |
|---|---|
| Fetched | 859 |
| No usable address or point | 1 |
| Pet bakery, bottle shop chain (Dan Murphy's), office or room address | 4 |
| Within 100 m of a seats venue with a like name | 355 |
| Within 100 m of a like name in Overture (110), checked (5) or liquor (1) | 116 |
| **Shipped** | **383**: 280 takeaway, 77 supermarket or grocer, 7 fruit and vegetable, 19 bakery |

The seats part is unchanged (1,154 places), so the census tier is now 1,537. The read date is now 2026-12-08, so the tier turns "old" on 2027-06-08 and is hidden after 2027-12-08.

Size: generated file 121 KB to 163 KB (27.8 to 36.5 KB gzip). Built lazy chunk holding the register 132.5 KB to 172.9 KB (33.1 to 41.8 KB gzip). First load unchanged (216 KB gzip, budget 240 KB).

App changes: register places can be grocers, fruit shops and bakeries; Type and Fresh produce filter them by kind; they have no price ("Price not known", except chains); "Where to get it" still lists only takeaways and cafes from a register.

## Doubtful

- Points are the council's building points, not checked against Vicmap.
- The census class is the council's: some "takeaway" rows are dessert, juice or tea counters, and some grocers also sell liquor.
- Some names are company names ("Coles Supermarkets Australia Pty Ltd"); "Vic Market Stalls Shed H" and "Shed I" are stall sheds, not one business each.
- A like-name test cannot catch a venue listed under a different name elsewhere, so some places may appear twice.
- The shop kind words read to screen readers are English only, as on not-checked rows.
