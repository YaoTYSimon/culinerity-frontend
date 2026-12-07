# Printed prices by name keyword (2026-12-07)

Offline count from our own dataset (`2026-10-27-nearby-places.json`), nothing fetched. It is background for a possible generalised classification later; no classification code was changed.

Method: takeaway and cafe-restaurant venues with 2 or more printed prices (280). Each venue's band is the app's median rule (at most $15 budget, up to $35 mid, above high). Keywords are matched on the venue name only, so a venue can sit in several rows. Chains are not separated out.

| Keyword in name | Venues | Budget | Mid | High |
|---|---|---|---|---|
| all priced eateries | 280 | 46 (16%) | 223 (80%) | 11 (4%) |
| kind: takeaway | 45 | 22 (49%) | 23 (51%) | 0 (0%) |
| kind: cafe-restaurant | 235 | 24 (10%) | 200 (85%) | 11 (5%) |
| fish and chips / seafood takeaway | 26 | 15 (58%) | 11 (42%) | 0 (0%) |
| kebab / souvlaki / gyros | 10 | 2 (20%) | 8 (80%) | 0 (0%) |
| pizza | 53 | 11 (21%) | 42 (79%) | 0 (0%) |
| bakery | 0 | 0 (0%) | 0 (0%) | 0 (0%) |
| cafe / coffee / espresso | 32 | 3 (9%) | 29 (91%) | 0 (0%) |
| chicken / charcoal | 3 | 0 (0%) | 3 (100%) | 0 (0%) |
| burger | 9 | 2 (22%) | 7 (78%) | 0 (0%) |
| pho / Vietnamese | 5 | 0 (0%) | 5 (100%) | 0 (0%) |
| dumpling / noodle | 10 | 0 (0%) | 10 (100%) | 0 (0%) |
| Chinese | 5 | 0 (0%) | 5 (100%) | 0 (0%) |
| Indian / Nepali | 12 | 0 (0%) | 12 (100%) | 0 (0%) |
| Thai | 7 | 0 (0%) | 7 (100%) | 0 (0%) |
| Japanese / sushi | 5 | 0 (0%) | 4 (80%) | 1 (20%) |
| bar / wine / pub | 19 | 2 (11%) | 16 (84%) | 1 (5%) |
| restaurant (word in name) | 36 | 2 (6%) | 32 (89%) | 2 (6%) |
| fine dining (word in name) | 0 | 0 (0%) | 0 (0%) | 0 (0%) |
| no keyword above | 88 | 14 (16%) | 66 (75%) | 8 (9%) |

## Reading it
- Only two signals lean cheap: kind `takeaway` (about half budget) and fish and chips (58% budget). Neither is strong enough to call an unpriced venue budget with confidence.
- Cafes, pizza, kebab and souvlaki are mostly mid under this rule. For pizza and kebab that partly reflects what we record: the large pizza, and wraps or plates at $16 to $20, just above the $15 line.
- No name keyword predicts high. The 11 high venues are mostly names with no keyword, so high should stay tied to printed prices.
- Bakery and "fine dining" have no priced examples. Rows under about 10 venues (chicken, burger, pho, Chinese, Thai, Japanese) are too small to rely on.

## Biases
The sample is venues whose own page prints dollar prices that our rules accept. Menus that print bare numbers ("28"), PDFs or script-only menus are missing, and these include many fine dining and some pho and dumpling venues. Dish choice (up to 3 mains) was made by hand.
