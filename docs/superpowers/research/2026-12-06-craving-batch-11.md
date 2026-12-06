# Cravings batch 11 (2026-12-06)

Nine more cravings on the same engine as batches 3 to 10 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`; the recipes file only gained the new ingredient rows because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0). The official "Nutrient profiles" workbook (foodstandards.gov.au, `AFCD Release 3 - Nutrient profiles.xlsx`, 2,107,021 bytes, sha256 14cb3e73dbf58987b440e6299624c0fefd7a4e61591fc1f753995d9534e0efc9, same as earlier batches) was downloaded once into a new scratch directory outside the repo and never committed. Eight new rows were read from sheet "All solids & liquids per 100 g" (checked 2026-12-06), by code and by script rather than retyped: potato wedges, purchased frozen, baked F007411; snack cracker, plain F001126; granola, toasted, with nuts and seeds F009807; wafer and cream layer bar, chocolate-coated F000372; cherry and coconut bar, dark chocolate-coated F000279; peanut, chocolate-coated F003114; sultana, chocolate-coated F003118; soft drink, cola flavour F008402. Energy is "with dietary fibre, equated" (kJ), plus protein, total fibre, total sugars and sodium. Existing rows reused: sour cream, cheddar, avocado, toasted white bread, natural yoghurt, vanilla ice cream.
- Swaps: only foods already in the file. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only; Wikibooks for Anzac biscuits): avocado-salsa pita chips, spiced mixed nuts, lentil and sweet potato patties, pizza scrolls, chicken-veg nuggets, mini omelettes, spinach egg roll-ups, banana bread slice, carrot-date-oat biscuit, tropical frozen yoghurt bites, Anzac biscuits, two smoothies. A test checks each craving has at least one credited swap.
- Photos: Pixabay (Pixabay Content Licence, API, small 640 px versions only), each looked at before use; credits in `src/assets/photos/credits.ts`. Five new files (about 330 kB, cropped square). The Pixabay key was read in the shell only and is not stored anywhere.
- Prices are author-labelled sample estimates (`isSample`); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
potato wedges with sour cream: avocado-salsa pita chips, lentil and sweet potato patties, pizza scrolls, chicken-veg nuggets. cheese and crackers: avocado-salsa pita chips, lentil and sweet potato patties, mini omelettes, pizza scrolls. smashed avocado on toast: avocado-salsa pita chips, spinach egg roll-ups, mini omelettes, pizza scrolls. yoghurt and granola cup: both smoothies, tropical frozen yoghurt bites, carrot-date-oat biscuit. wafer bar: carrot-date-oat biscuit, banana bread slice, tropical frozen yoghurt bites, strawberry-yoghurt smoothie. Cherry Ripe style bar: carrot-date-oat biscuit, banana bread slice, Anzac biscuits, tropical frozen yoghurt bites. chocolate-coated peanuts: spiced mixed nuts, carrot-date-oat biscuit, banana bread slice, avocado-salsa pita chips. chocolate-coated sultanas: tropical frozen yoghurt bites, carrot-date-oat biscuit, banana bread slice, strawberry-yoghurt smoothie. cola float: both smoothies, tropical frozen yoghurt bites, carrot-date-oat biscuit.

Computed serve figures (kJ, total sugars g): wedges 1524, 0.6; cheese and crackers 1123, 2.1; avocado toast 1267, 2.2; granola and yoghurt 1347, 15.5; wafer bar 941, 23.2; Cherry Ripe style 893, 24.3; choc peanuts 934, 15.0; choc sultanas 767, 24.2; cola float 896, 35.6.

Draft names were added for all 13 languages (machine-written, unreviewed).

## Dropped, not tuned
- Every candidate swap was pre-checked with the generator's own rules and only passing ones written. The generator rejected nothing in the final build.
- Ice block / icy pole: AFCD has stick rows (water-based F004421, milk-based F004419) but a 60 to 70 g serve is 170 to 390 kJ, so only one smoothie passes; dropped as too weak. Nougat and caramel bar (Mars style) had an AFCD row but no honest photo (Pixabay shots show almond or peanut versions or a branded wrapper), and four chocolate bars was enough.
- No AFCD row, so not added: onion rings, coleslaw, French toast, breakfast burrito, sherbet, fudge, Paddle Pop, Splice, Zooper Dooper, Golden Gaytime, sports drink, garlic bread by that name (already a craving). Earlier notes stand for jelly, cordial, chicken parmigiana, samosa, Turkish delight, frozen yoghurt, potato cake, arancini, cannoli, tiramisu, dosa, gulab jamun, jalebi, kunafa, mooncake, tteokbokki, injera, fairy bread, chocolate crackle, rum balls, iced Vo-Vo, churros, waffles, crepes and funnel cake.
- Covered by an existing craving: Hawaiian pizza (pizza), popcorn chicken (chicken nuggets), curly fries (hot chips), yoghurt-coated snacks (muesli bar), pancakes (doughnut and pancakes), flat white (no sensible credited swap), corn on the cob (no like-for-like credited swap).
- Photos: no honest photo for Cherry Ripe, chocolate-coated peanuts or sultanas (only raisins, cherries, candy bars of other kinds) or cola float (only a glass of cola over ice, no ice cream), so all four are in `DRAWING_ONLY`. Rejected: a glossy 3D-looking popsicle render (9568309), a Nestle Bar One with the wrapper showing (1636220), Mars/Snickers cut-open bars (almonds or peanuts, not nougat and caramel), and a plain avocado toast (10478962) that looked AI-generated.

## Photo judgments
- Wedges (viarami 6700762): oven-roasted potato wedges with garlic and parsley on a white plate. Real, home-style; no sour cream and not takeaway-style.
- Cheese and crackers (stevepb 650029): crackers, sliced cheese, jam and dried tomatoes with a cheese slicer. Clean stock shot, a little platter-styled.
- Smashed avocado on toast (pen_ash 4488463): real cafe photo on sourdough, with feta, radish and a poached egg that the recipe does not count.
- Yoghurt and granola (Pexels 1846085): a white bowl of muesli, yoghurt and berries; a bowl rather than a cup, with berries not counted; a little styled.
- Wafer bar (janeb13 1200318): a four-finger milk chocolate wafer bar with a faint embossed brand mark; the wafer is not visible. Flagged for a human look.

## Estimates to sanity-check
Serve weights and prices of all nine items. Stand-ins: frozen baked wedges (150 g) plus 30 g sour cream, no sweet chilli sauce (no AFCD row) and no frying oil; snack crackers and cheddar 30 g each; 80 g avocado on 60 g toasted white bread, no egg or feta; 50 g granola with 150 g natural yoghurt; one row each for the wafer bar (45 g), cherry-coconut bar (50 g), choc peanuts (40 g) and choc sultanas (40 g); cola 200 g with 60 g vanilla ice cream.

## Weak matches flagged for a human check
- Several swaps are lower-kJ baked snacks, patties or smoothies rather than like-for-like foods (for example wedges to lentil patties, cola float to a smoothie).
- Keyword overlaps: "spider" (cola float), "kit kat" with the chocolate craving, "cheese and crackers" with cheese snacks.
- Smashed avocado on toast is already a modest food; it is kept because it is a common cafe order.
