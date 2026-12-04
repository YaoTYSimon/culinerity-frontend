# Cravings batch 5 (2026-12-05)

Eleven more cravings on the same engine as batches 3 and 4 (`2026-10-27-cultural-food.json`, then `npm run build:cultural`; the recipes file did not change because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0), only rows already in the cultural file (checked 2026-12-05). No row was added; every takeaway item is an author estimate from existing rows, said in each `recipeBasis` (stand-ins are named there).
- Swaps: only foods already in the file. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only; Wikibooks for simple nachos): banana bread slice, carrot-date-oat biscuit, banana-blueberry pikelets, tropical frozen yoghurt bites, lentil-sweet-potato patties, simple beef nachos, avocado-salsa pita chips, chicken-avocado soft tacos, baked fish, beef-veg sausage rolls, spinach egg roll-ups, san choy bow, vegetarian sushi, ginger chicken stir-fry, two smoothies. A test checks each craving has at least one credited swap.
- Photos: Pixabay (Pixabay Content Licence), chosen by the author and each looked at before use; creators and page links in `src/assets/photos/credits.ts`. Eleven new files (696 kB, cropped square): lamington, cinnamon scroll, hash browns, loaded fries, fish burger, curry puffs, bao, nasi goreng, custard tart, hot chocolate, pho.
- Prices of takeaway items are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
lamington: banana bread slice, carrot-date-oat biscuit, tropical frozen yoghurt bites, banana-blueberry pikelets. cinnamon scroll: banana bread slice, carrot-date-oat biscuit, pikelets. hash browns and potato gems: lentil-sweet-potato patties. loaded fries: simple beef nachos, avocado-salsa pita chips, lentil-sweet-potato patties, chicken-avocado soft tacos. fish burger: baked fish, soft tacos, patties, chicken souvlaki pita. curry puffs: beef-veg sausage rolls, lentil-sweet-potato patties, spinach egg roll-ups. bao: san choy bow, chicken rice paper rolls, vegetarian sushi. nasi goreng: chicken-vegetable fried rice, ginger chicken stir-fry, chicken adobo rice. custard tart: banana bread slice, carrot-date-oat biscuit, frozen yoghurt bites, pikelets. hot chocolate: banana-blueberry and strawberry-yoghurt smoothies. pho: chicken rice paper rolls, vegetarian sushi, chicken pho, beef pho.

Draft names were added for all 13 languages (machine-written, unreviewed like the rest).

## Dropped, not tuned
The generator rejected these swaps, so they were removed: hash browns to mini omelettes, spinach egg roll-ups and zucchini frittata; curry puffs to pumpkin-chickpea-coconut curry; bao to chicken cabbage dumplings (kJ); nasi goreng to tofu noodle stir-fry (sugars); pho to san choy bow (sugars), ginger chicken stir-fry and tofu noodle stir-fry.
- Pho, retried: batch 4 found no passing credited swap. Vegetarian sushi (added since) passes the rules, so pho is back. It is a weak match (a cold roll for a hot soup) and is flagged here for a human check; the other credited swaps still fail.
- Not added: croissant (found under the existing pastry craving, so a second craving would split the search), hot dog and popcorn (no AFCD row), iced coffee (no coffee row), cheesecake (no cream cheese row), chicken parmigiana (no breadcrumb row, no sourced data), calamari (no squid row), katsu curry (no crumb row), ramen (no broth row, sodium would be badly low), bagel (no row, no cream cheese).
- Hash browns and potato gems are one craving because one honest recipe (potato and frying oil) covers both; the photo is a hash brown. Batch 3 had dropped lamington and potato gems for lack of a photo; lamington now has one and the tests were updated.

## Estimates to sanity-check
Serve weights and prices of all eleven items. Stand-ins: sugar for lamington and scroll icing, puff pastry for custard tart pastry, raw pork mince for bao filling, cheddar for loaded-fries cheese, battered shark for fish fillet, canola oil for frying, cocoa plus sugar for the hot chocolate mix. Pho broth, and sauces generally, are left out, so energy and sodium are likely low.
