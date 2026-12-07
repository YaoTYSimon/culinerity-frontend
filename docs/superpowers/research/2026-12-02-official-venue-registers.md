# Official open registers that could confirm venues exist (evaluation only)

Checked 2026-12-02. Nothing here is ingested into the app; this note only evaluates possible future "official register" tiers. Measured with count queries and `limit=3..5` samples only (well under 100 KB downloaded). No OpenStreetMap, Nominatim or Foursquare-derived data was considered.

## (a) City of Melbourne: CLUE "Café, restaurant, bistro seats" (best candidate)

- Dataset: `cafes-and-restaurants-with-seating-capacity`, https://data.melbourne.vic.gov.au/explore/dataset/cafes-and-restaurants-with-seating-capacity/ (API: `https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/cafes-and-restaurants-with-seating-capacity/records`). Mirrored on data.vic.gov.au as `cafe-restaurant-bistro-seats`.
- Licence: API field `license` = "CC BY", url https://creativecommons.org/licenses/by/4.0/legalcode (Creative Commons Attribution 4.0). The data.vic.gov.au mirror labels it `other-open`, so confirm the wording on the City of Melbourne page before shipping; attribution to City of Melbourne is required either way.
- Records: 66,356 rows across census years 2002 to 2024 (one row per establishment per seating type, indoor or outdoor). Census year 2024: 3,249 rows over 1,324 distinct properties; by industry in 2024: Cafes and Restaurants 2,435 rows, Takeaway Food Services 458, Pubs/Taverns/Bars 188, plus small counts of bakeries, catering, accommodation. Rows per year 2020 to 2024: 3,242 / 3,167 / 3,031 / 3,066 / 3,249.
- Dates: API `modified` 2021-11-02, `data_processed` 2026-03-16; description says "The data covers the period 2002-2024".
- Fields: census_year, block_id, property_id, building_address, clue_small_area, trading_name, business_address, industry_anzsic4_code and description, seating_type, number_of_seats, longitude, latitude.
- Trading names and street addresses: yes, both (e.g. "Noulboo Korean chicken & pork", "551 Flinders Street MELBOURNE VIC 3000", with lat/lon). Some addresses are tenancy-style ("Tenancy 8, Alfred Deakin Building Federation Square 2 Swanston Street").
- Limits: City of Melbourne municipality only (CBD, Docklands, Southbank, Carlton, North Melbourne, Parkville, East Melbourne, Kensington, Southbank etc.; not South Yarra, Richmond, Collingwood, Brunswick, Footscray, Box Hill, Glen Waverley). Annual snapshot (census taken around Feb to Jun of 2024), so venues closed or renamed since then are still listed and new ones are missing. Only establishments with dining seats are included, so takeaway-only shops without seats are absent here. Coordinates are building-level (several tenancies share one point), so they would still need the Vicmap 50 m check.
- Companion dataset `business-establishments-with-address-and-industry-classification` (413,550 rows, 2002 to 2024, same licence): trading_name, business_address, ANZSIC4, lat/lon, no seats. The 2024 extract includes takeaway and cafe rows that have no seating, so it fills the gap above. Same snapshot limits.

## (b) Victorian state and council datasets (data.vic.gov.au)

- Searching the CKAN catalogue (`discover.data.vic.gov.au`) for "food premises", "registered food premises", "food act", "council registered businesses", "street trading" returned no council or state register of food premises. Under the Food Act the registers are held by 79 councils and are not published as open data with names and addresses, as far as this catalogue shows. No other council dataset with venue names turned up.
- Liquor Control Victoria, "Victorian liquor licences by location", https://discover.data.vic.gov.au/dataset/victorian-liquor-licences-by-location. Licence: "Creative Commons Attribution 4.0 International". Monthly stocktake of all active liquor licences; latest file "30 September 2026" (catalogue updated 2026-11-03), a 3,951,691 byte xlsx (not downloaded; record count not measured). Fields per the description: licence type, business name, trading hours, physical and postal address, council area, postcode, latitude/longitude. Warning in the description: "Addresses are provided as specified on the licence application, do not necessarily adhere to Australian Standards and may be outdated or otherwise inaccurate."
- Sibling "Victorian liquor licences split by licence type" (CC BY 4.0, updated 2026-06-10) has a separate CSV per licence type, including "Restaurant and cafe licence", with licensee and business names, operational address, suburb, postcode, maximum patron capacity and geocode. On 2026-12-02 its CSV resource links (cloudfront `.../liqvic/Restaurant_and_cafe_Licence.csv`) returned HTTP 404, so use the monthly by-location file instead.
- Limits: statewide (covers all our target suburbs) but only premises that hold a liquor licence: licensed restaurants, bars, pubs, some cafes. BYO-only, unlicensed cafes, takeaways and most bakeries are missing. "Business name" can be the licensee's legal entity rather than the trading name. Licences stay active for closed-but-not-surrendered venues.

## (c) Federal and other registers

- ABN Bulk Extract, https://data.gov.au/data/dataset/abn-bulk-extract (updated 2026-12-01 in the catalogue), licence "Creative Commons Attribution 3.0 Australia". Holds legal name, business and trading names, state and postcode of main business location only. No street address and no coordinates, and it is not limited to food, so it cannot confirm a venue at an address. Not suitable.
- No national food-business register with addresses exists (FSANZ and state health departments publish none as open data). Not found: a Victorian "registered food premises" open dataset.

## Recommendation

1. Best first tier: the City of Melbourne CLUE seats dataset (CC BY 4.0, trading name plus address plus coordinates, 2,435 cafe/restaurant rows in 2024), restricted to the 2024 census year and cross-checked against Vicmap. Label it "Council census 2024, may have closed", never "checked", and add the CC BY attribution. It covers only the City of Melbourne area.
2. Second tier for the rest of Victoria: the monthly liquor licence by-location file (CC BY 4.0), for licensed venues only, with the address-accuracy caveat above. Needs a ~4 MB download, so do it once on Wi-Fi.
3. Neither source gives menus, prices or opening hours; both only confirm existence, so they sit below the hand-checked tier and Overture.

## Update 2026-12-06: recommendation 1 ingested

The user approved ingesting the City of Melbourne register. The licence was re-read on the City of Melbourne dataset page (the page's own metadata, same wording as the API): licence "CC BY", link https://creativecommons.org/licenses/by/4.0/legalcode, so reuse with attribution is allowed (the data.vic.gov.au "other-open" label is the mirror's). Source used: the cafes and restaurants dataset only, census year 2024 (3,249 rows; the business-establishments companion was not needed). Kept cafe/restaurant and takeaway venues only (1,994 distinct), then dropped 58 already checked and 782 already in Overture, leaving 1,154 shipped as the "Council census 2024, may have closed" tier (27.8 KB gzip, bundled). Not cross-checked against Vicmap. Recommendation 2 (the 3.95 MB liquor licence by-location file) is still a later step, to be done once on Wi-Fi. See docs/FEATURES.md for the full description.

## Update 2026-12-07: recommendation 2 ingested

Licence re-read on the DataVic dataset page: "License: Creative Commons Attribution 4.0 International" (`https://creativecommons.org/licenses/by/4.0/`). Used the by-location file "30 September 2026" only (3,951,691 bytes, one download). Its columns are Licence Number, Licensee, Trading As, Licence Category, Trading Hours, Patron Capacity, Street Address, Suburb, Postcode, Council, Region, Metro/Regional, Latitude, Longitude and postal address.

Correction to section (b): the file's latitude and longitude cannot be trusted row by row. Many points are far from their address and some are shared by unrelated suburbs. The build keeps a row only if an Overture place with the same postcode is within 1 km of the register's point (823 of 5,140 usable rows fail). Before each refresh, check whether Liquor Control Victoria has fixed the geocode.

Result: 23,169 licences read, 1,857 restaurant and cafe places shipped as the "Liquor licence register, may have closed" tier. See docs/FEATURES.md.
