# Cravings batch 9 (2026-12-06)

Nine more cravings on the same engine as batches 3 to 8 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`; the recipes file only gained the new ingredient rows because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0). The official "Nutrient profiles" workbook (foodstandards.gov.au, `AFCD Release 3 - Nutrient profiles.xlsx`, 2.1 MB) was downloaded into a new scratch directory outside the repo and never committed. Ten new rows were read from sheet "All solids & liquids per 100 g" (checked 2026-12-06), by code and by script rather than retyped: pastry filled with spinach and cheese, frozen, baked F006493; Weet-Bix F001844; Coco Pops F001807; naan, commercial F001647; meringue, commercial F005522; cream, thickened, regular fat F003270; sticky date pudding, homemade F007529; carrot cake, commercial, iced F002100; sponge cake, commercial, filled with jam and cream F002177; doughnut dusted with cinnamon and sugar F003573. Energy is "with dietary fibre, equated" (kJ), plus protein, total fibre, total sugars and sodium, as for every earlier row. Pavlova has no AFCD row of its own, so it is built from meringue, cream, strawberries and passionfruit (author estimate, labelled); loukoumades likewise from a cinnamon doughnut row plus honey.
- Swaps: only foods already in the file. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only; Wikibooks for Anzac biscuits): pizza scrolls, mini omelettes, spinach egg roll-ups, beef-veg sausage rolls, avocado-salsa pita chips, banana bread slice, banana-blueberry pikelets, carrot-date-oat biscuit, tropical frozen yoghurt bites, Anzac biscuits, two smoothies. A test checks each craving has at least one credited swap.
- Photos: Pixabay (Pixabay Content Licence, API, small 640 px versions only), chosen by the author and each looked at before use; creators and page links in `src/assets/photos/credits.ts`. Seven new files (about 460 kB, cropped square): spanakopita, sweet cereal, naan, pavlova, carrot cake, sponge cake, loukoumades.
- Prices are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
spanakopita: pizza scrolls, mini omelettes, spinach egg roll-ups, beef-veg sausage rolls. Weet-Bix with milk: strawberry-yoghurt smoothie, banana-blueberry pikelets, mini omelettes. sweet cereal (Coco Pops style): both smoothies, banana bread slice, banana-blueberry pikelets. naan: spinach egg roll-ups, pizza scrolls, avocado-salsa pita chips. pavlova: strawberry-yoghurt smoothie, tropical frozen yoghurt bites, banana-blueberry pikelets, carrot-date-oat biscuit. sticky date pudding: banana bread slice, carrot-date-oat biscuit, Anzac biscuits, tropical frozen yoghurt bites. carrot cake: banana bread slice, carrot-date-oat biscuit, banana-blueberry pikelets, Anzac biscuits. sponge cake: banana bread slice, banana-blueberry pikelets, strawberry-yoghurt smoothie, tropical frozen yoghurt bites. loukoumades: banana-blueberry pikelets, banana bread slice, carrot-date-oat biscuit, tropical frozen yoghurt bites.

Computed serve figures (kJ, total sugars g): spanakopita 1700, 3.8; Weet-Bix with milk 830, 8.8; sweet cereal 1049, 20.3; naan 1102, 5.4; pavlova 1194, 35.2; sticky date pudding 2211, 57.9; carrot cake 1944, 36.6; sponge cake 1373, 33.8; loukoumades 1499, 25.4.

Draft names were added for all 13 languages (machine-written, unreviewed like the rest).

## Dropped, not tuned
- Every candidate swap was checked with the generator's own rules first (not worse on two of kJ, sugars and price; not more than 10% more kJ or 5 g more sugars), and only passing ones were written, choosing sensible pairings among those that pass (for example no chicken nuggets for a cereal). The generator rejected nothing in the final build.
- No AFCD row found, so not added: arancini, cannoli, tiramisu, gelato (as its own item), dosa, chai latte, gulab jamun, jalebi, kunafa, shawarma meat, congee, mooncake, fry bread, hangi, kimchi fried rice, tteokbokki, roti or paratha, hoppers, injera. Earlier notes still stand for samosa, Turkish delight, frozen yoghurt and potato cake, and jelly, cordial and chicken parmigiana were not re-added.
- Already a craving or covered by one: pizza, burger and fried chicken (older cravings), Milo (a keyword of flavoured milk), gyros and souvlaki, kebab, doughnuts (loukoumades is added separately because the Greek name is what people search), bubble tea, sausage rolls, iced coffee, falafel wrap and hummus plate (existing home food and ingredients, not takeaway cravings).
- Dolmades: an AFCD vine leaf row exists (F009491), but the dish is about 720 kJ a serve and the only credited foods that pass the rules are chicken nuggets, lentil patties, omelettes, pita chips, nuts and pizza scrolls, which are not sensible swaps, so it was dropped rather than shipped with loose pairings.
- Photos: no honest photo for Weet-Bix (Pixabay has no wheat biscuit cereal, only fields, muesli and other cereals) or sticky date pudding (only caramel candies, panna cotta and berry desserts), so both are in `DRAWING_ONLY`. A pavlova by Derekpics had black side bars that would not crop out and was rejected for the plainer ponce_photography one; naan by tehzeebkazmii was not used (same contributor rejected in batches 7 and 8) and an Afghan-style bread on slate was rejected as a styled stock shot.

## Photo judgments
- Spanakopita (kbmars 2680479): a filo roll on a blue plate with onion and garlic behind, spinach visible at the cut end. A home-style photo; it is a roll rather than a slice. Another candidate (djpresc16 1759336, triangles with a yoghurt dip) was a plausible alternative but not tagged spanakopita.
- Sweet cereal (sanjinerpa1 6864686): chocolate cereal balls in milk in an enamel bowl. Looks like a film photograph; no brand visible.
- Naan (cegoh 760525): two naan on a plate with curry and peas. Real, shows the item with a meal.
- Pavlova (ponce_photography 1470226): a whole pavlova with cream and berries, held by hands. Real-looking; a little styled and a whole cake rather than a slice.
- Carrot cake (Sophkins 2351388): iced carrot tray bake cut into squares with walnuts. Slightly styled, but the item is clear.
- Sponge cake (linpar 2680415): small jam and cream sponges dusted with icing sugar on a glass stand. Matches the jam and cream sponge; small cakes rather than a slice.
- Loukoumades (vmangalmurti 2680252): a tray of syrup-glazed puffs. Real; no honey jar or plate, so it shows the item only.

## Estimates to sanity-check
Serve weights and prices of all nine items. Stand-ins: frozen spinach and cheese pastry for a bakery spanakopita (no butter-brushed filo, no extra feta); full cream milk (150 g) for the cereal bowls and no added sugar; one meringue row for a baked pavlova shell (sugar 89 g per 100 g, so pavlova sugars may be a little high); thickened cream, strawberries and passionfruit counted by hand; one cinnamon doughnut row for fried dough puffs plus 20 g honey (no syrup beyond the honey); one homemade sticky date pudding row (the AFCD says homemade, may not count the sauce); one jam and cream sponge row for any sponge. Sugars for the three puddings and cakes are AFCD total sugars.

## Weak matches flagged for a human check
- Weet-Bix with milk is already a modest breakfast (830 kJ, 8.8 g sugars). Its swaps (a smoothie, pikelets, omelettes) are alternatives for variety rather than clear improvements; it was kept because it is a staple many communities name, but a human may prefer to drop it.
- Sponge cake photo shows individual small cakes, and the pavlova photo a whole one.
- Spanakopita swaps to savoury baked items (pizza scrolls, omelettes, sausage rolls) as the closest credited foods, not a like-for-like pastry.
- Keyword overlap: naan with takeaway curry (`naan`), cereal cravings share the keyword "cereal and milk" with each other, and loukoumades overlap doughnut keywords (`greek donuts`). A search for those words finds both.
