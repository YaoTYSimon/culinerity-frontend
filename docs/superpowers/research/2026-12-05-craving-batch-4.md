# Cravings batch 4 (2026-12-05)

Ten more cravings on the same engine as batch 3 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`; the recipes file did not change because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0), only rows already in the cultural file (checked 2026-12-05). The workbook was still not available, so no row was added; every takeaway item is an author estimate from existing rows, said in each `recipeBasis`.
- Swaps: only foods already in the file, so every swap has an existing credit or tradition source. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only): banana bread slice, carrot-date-oat biscuit, banana-blueberry pikelets, spinach egg roll-ups, san choy bow, beef-veg sausage rolls, pizza scrolls, ginger chicken stir-fry, chicken-avocado soft tacos. Foods with a tradition only show once a person picks a tradition, so each craving was given at least one credited swap (a test checks this).
- Photos: Pixabay (Pixabay Content Licence), chosen by the author and each looked at before use; creators and page links in `src/assets/photos/credits.ts`. Six new files (454 kB): banh mi, laksa, pide, roast chicken and chips, scones, souvlaki. Dumplings and spring rolls already had photos under their own ids.
- Prices of takeaway items are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
banh mi: tofu banh mi, chicken rice paper rolls, chicken souvlaki pita, beef-veg sausage rolls. laksa: chicken noodle bowl, chicken pho, chicken rice paper rolls, ginger chicken stir-fry. gozleme: spinach egg roll-ups, zucchini frittata. scones: banana bread slice, carrot-date-oat biscuit, banana-blueberry pikelets. vanilla slice: banana bread slice, carrot-date-oat biscuit. dumplings and dim sims: chicken cabbage dumplings, san choy bow. spring rolls: chicken rice paper rolls, san choy bow. pide: baked kibbeh, chicken shish rice, mujaddara, pizza scrolls, beef-veg sausage rolls. roast chicken and chips: chicken adobo rice, chicken-vegetable fried rice, tabbouleh, ginger chicken stir-fry. souvlaki wrap: chicken souvlaki pita, fattoush, chicken-avocado soft tacos.

The generator accepted every swap above; the ones it rejects were not kept and nothing was tuned. Draft names were added for all 13 languages (machine-written, unreviewed like the rest).

## Dropped, not tuned
- Pho: the only swaps that pass (chicken and beef pho) have a tradition and no credit, so a guest would see no swap; the credited foods fail the kJ or sugar rules.
- Butter chicken and rice (takeaway): built and passing, then removed because it takes the "butter chicken" search from the existing jar-sauce craving (existing tests rely on it).
- Iced coffee: no coffee row and no honest coffee swap (a fruit smoothie is not one). Hot dog and popcorn: no AFCD row. Chicken parmigiana: no sourced data and above the $15 price ceiling. Cheesecake and banoffee: no cream cheese or cream row.
- Photos: no honest Pixabay photo for gozleme (the match was a woman at a stall; the other was an unlabelled rolled flatbread) or vanilla slice, so both keep the drawn icon (listed in `DRAWING_ONLY` in `photos.test.ts`).
- Laksa, dropped in batch 2, is back: existing swap foods that pass now exist.

## Estimates to sanity-check
Serve weights and prices of all ten items. Stand-ins: raw pork mince for banh mi pork, sugar for jam and icing, cheddar for pide cheese, yoghurt for tzatziki, canola oil for laksa paste and frying. Chicken is counted at raw weight, so roast chicken energy is likely low; sauces are left out, so sugars are low.
