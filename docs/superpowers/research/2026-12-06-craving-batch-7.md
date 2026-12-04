# Cravings batch 7 (2026-12-06)

Seven more cravings on the same engine as batches 3 to 6 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`; the recipes file only gained the new ingredient rows because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0). The official "Nutrient profiles" workbook (foodstandards.gov.au, `AFCD Release 3 - Nutrient profiles.xlsx`, 2.1 MB) was downloaded into a new scratch directory outside the repo and never committed. Seven new rows were read from sheet "All solids & liquids per 100 g" (checked 2026-12-05), by code and by script rather than retyped: coffee flat white/latte/cappuccino with regular fat milk F009796, energy drink (Red Bull) F008421, croissant plain F003305, danish sweet all types F010173, instant wheat noodles flavoured boiled undrained F006054, popcorn commercial butter flavoured salted F006844, bagel white flour F000233. Energy is "with dietary fibre, equated" (kJ), plus protein, total fibre, total sugars and sodium, as for every earlier row.
- Swaps: only foods already in the file. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only): banana-blueberry and strawberry-yoghurt smoothies, pizza scrolls, beef-veg sausage rolls, mini omelettes, carrot-date-oat biscuit, banana bread slice, banana-blueberry pikelets, creamy vegetable pasta, vegetarian sushi, avocado-salsa pita chips, spiced mixed nuts, spinach egg roll-ups. Chicken pho and beef pho (not recipe-credited) are also swaps for ramen. A test checks each craving has at least one credited swap.
- Photos: Pixabay (Pixabay Content Licence, API, small 640 px versions only), chosen by the author and each looked at before use; creators and page links in `src/assets/photos/credits.ts`. Seven new files (about 575 kB, cropped square): iced coffee, energy drink, croissant, danish, ramen, popcorn, bagel.
- Prices of takeaway items are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
iced coffee: banana-blueberry and strawberry-yoghurt smoothies. energy drink: the same two smoothies. croissant: pizza scrolls, beef-veg sausage rolls, mini omelettes, carrot-date-oat biscuit. danish: banana bread slice, carrot-date-oat biscuit, banana-blueberry pikelets, pizza scrolls. ramen: chicken pho, beef pho, creamy vegetable pasta, vegetarian sushi. popcorn: avocado-salsa pita chips, spiced mixed nuts. bagel with cream cheese: spinach egg roll-ups, pizza scrolls, banana bread slice, mini omelettes.

Computed serve figures (kJ, total sugars g): iced coffee 1089, 21.1; energy drink 455, 27.0; croissant 1054, 3.6; danish 1430, 18.0; ramen 1482, 1.0; popcorn 821, 0.2; bagel 1535, 6.3.

Draft names were added for all 13 languages (machine-written, unreviewed like the rest).

## Dropped, not tuned
- Jelly (150 g prepared, 345 kJ, 19.8 g sugars) and cordial (250 ml diluted, 268 kJ, 16.3 g sugars): every cultural and credited food in the file (the ones with computed nutrition) was checked against the generator's rules before building and none passed (all are either higher in kJ by more than 10% or worse on two of kJ, sugars and price), so neither was added. The AFCD has rows for both (jelly F004615, cordial F009927).
- Chicken parmigiana: a takeaway parma with chips would be over the $15 price ceiling and no sourced price exists, so it stays out (the breadcrumb row from batch 6 would now allow the nutrition).
- The generator rejected no swap in the final build: the candidate swaps were checked with its own rules first and only those that pass were written.
- Photos: Pixabay results from one contributor (tehzeebkazmii) for danish and bagel looked staged or digitally generated, as the batch 6 chicken wrap did, and were rejected. A cafe display of croissants and pains au chocolat was rejected for danish because it did not show the item. The chosen danish is a plate of custard and jam danishes.

## Photo judgments
- Iced coffee (viarami 6996425): a real-looking iced latte in a glass on a wooden bench. The source had black bars at the sides, which were cropped off, so it is slightly enlarged. Alternative rejected: iced coffee with whipped cream and heart waffles (more gourmet, not an everyday cafe drink).
- Energy drink (Gadini 1568095): a close-up of an opened black can with a glowing background, partly cut off ("ENERG" visible). It is an unbranded stock-style shot and a weak match for an everyday can; flagged for a human look. The other candidate was a hand pouring from a can that reads as cola.
- Croissant (herryway 101636): a pile of plain butter croissants in a bakery. Source bars cropped, as for the iced coffee.
- Danish (pixel1 892909): two custard and jam danish pastries on a plate. Looks like an ordinary photo.
- Ramen (takedahrs 2199962): a bowl of ramen with sliced pork and soft eggs, shot in a Japanese restaurant. A real photograph; it shows a restaurant bowl, richer than the modelled serve.
- Popcorn (MolnarSzabolcsErdely 4885565): a close-up of plain popcorn, no brand.
- Bagel (nils9three 3777460): sesame and poppy bagels beside a tub of cream cheese. A little styled, but it shows the item and its spread.
- None of the seven needed the drawing-only list.

## Estimates to sanity-check
Serve weights and prices of all seven items. Stand-ins: the hot latte row for iced coffee (plus 50 g ice cream), Red Bull for energy drinks, 250 ml treated as 250 g, boiled flavoured instant noodles in their cooking water for ramen noodles and broth, raw pork mince for sliced pork and raw egg for a soft-boiled egg (ramen energy and sodium are uncertain), one danish row for all fillings, one butter flavoured popcorn row for all popcorn. The ramen sample price is the $15 ceiling, which is probably low for a Melbourne takeaway bowl.

## Weak matches flagged for a human check
- Iced coffee and energy drink both swap to fruit smoothies only, the one drink family with recipe credit. Batch 6 declined iced coffee on this ground. Both pass the generator, but a smoothie is a milk or fruit drink rather than a coffee or a can of caffeine, so the pairing is loose.
- Croissant and danish keywords overlap the older Bakery pastry item (`croissant`, `danish`), and ramen overlaps instant noodles (`ramen`). A search for those words now finds both.
