# City of Casey "Emergency Food Relief Groups"

Checked 2026-12-08. The project owner approved adding this dataset, credited to Casey. This replaces the earlier decisions to leave it out.

## Source and licence

- Dataset page: https://data.casey.vic.gov.au/explore/dataset/emergency-food-relief-groups/information/ (25 rows; data modified 2026-09-03).
- Casey's own portal metadata: licence "CC BY 3". No licence link is given there. The CC BY 3.0 deed is https://creativecommons.org/licenses/by/3.0/ (the metadata does not name a country version).
- DataVic (`discover.data.vic.gov.au`) and data.gov.au: licence id "other-open". DataVic's licence text field also reads "CC BY 3".
- Credit: in the licence text of each source that uses the list, and the "Casey food relief list" entry in `src/content/dataLicences.ts` (shown under Places data credits and the places licences). No new translated UI wording; these credit texts are English, like the others.

## Method

The list was used to find groups. A row was added only where the organisation's own page confirms it, so it can sit in the checked tier. No existing not-checked tier fits an unconfirmed food support row (the bulk tier is built from and credited to Overture; the register tiers hold eateries and food shops), so those rows are not shown. Where the list and the operator disagree, the operator's page is used and the note says what the list says.

## Added (5)

| Place | Operator page confirms | Position |
|---|---|---|
| Berwick Church of Christ Food Pantry | Tuesdays 10:30am to 2pm by referral, Casey residents | Vicmap Address, exact (list point 79 m away) |
| Shepherd's Table, Narre Warren | first and third Saturday meals, food parcels, 496 Princes Highway | Casey list point |
| turning point Support Hub, Cranbourne East | Fridays 10am to 1pm (list says 1pm to 3pm); footer copyright 2020 | Casey list point |
| Sikh Volunteers Australia pickup, Langwarrin | free, Wed, Thu, Sat, Sun 5pm to 6pm (list describes home delivery) | Casey list point |
| Jireh Provide, Cranbourne (Cross Purpose Church) | free meal every Thursday at 12-14 Arundel Street (list shows two parks, Wednesday and Saturday) | Vicmap Address, exact |

The three list points could not be cross-checked: Vicmap Address queries returned no point for 496 Princes Highway (nearby numbers are consistent with the list point), 1785 South Gippsland Highway or 1565 Dandenong-Hastings Road.

## Not added

25 rows: 5 led to the additions above (one of the two Cross Purpose park rows led to Jireh Provide), 7 are already listed, 13 are left out.

- Already listed (7 rows): Doveton Neighbourhood Learning Centre, Transit Soup Kitchen, Hampton Park Uniting (one row, two records here), Casey North CISS, CIS Cranbourne, The Andrews Centre, Cranbourne Food Truck at Lesdon Avenue.
- Operator page says otherwise (3 rows): Manna 4 Life Doveton, Food Truck at 27 Childers Street, the other Cross Purpose park row (Timbarra Park).
- No visit site or usable address (4 rows): three St Vincent de Paul van stops, COOK4CALD (delivery only).
- Not confirmed on an own site (6 rows): Find A Penny, AFM Vic Care, Theodora's Cheerful Givers, Turning Point Lyndhurst, St Vincent de Paul Doveton Conference, Gethsemane (own page last modified 2020, no hours).

## For existing records (not changed here)

The list differs from records already in the app: Casey North CISS (list gives Suite 2, 30-32 Verdun Drive; its own site still gives 52-54 Webb Street), Doveton Neighbourhood Learning Centre (list gives Thursday and Friday 9:30am to 1:30pm) and Transit Soup Kitchen (list gives Monday, Wednesday and Thursday times). Re-read at the next refresh.

Parallel work: `feature/support62` had no new rows when this was written.
