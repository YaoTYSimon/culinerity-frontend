# Cravings batch 3 (2026-12-02)

Twelve more cravings on the same engine as batch 2 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0), only rows already in the cultural file. The AFCD workbook and its CSV were not available this time, so no new row was added and any food without a row is an author estimate from existing rows (said in each `recipeBasis`).
- Recipe ingredient lists (facts only, own method wording), read as text pages on 2026-12-02: Health and Wellbeing Queensland Vegetarian Sushi, Smoothie Bowl, Vegetable Shepherds Pie and Crispy Smashed Potatoes with Herb Salsa (licence assumed CC BY 4.0 from qld.gov.au/legal/copyright, page not confirmed). Only the first two ship.
- Photos: Pixabay (Pixabay Content Licence), chosen by the author, one per craving where a matching one exists; page links and creators are in `src/assets/photos/credits.ts`. Nine new files (515 kB). Fruit smoothie, cafe banana bread and spaghetti bolognese reuse existing photos that show the same dish.
- Rankings: none claimed (all unranked). The 2025 Time Out / Pack and Send snack list (Chiko Roll 1st, lamingtons 5th, meat pies 8th by search volume) is in the batch 1 research note and is not used as a claim here.
- Prices of takeaway sides are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); home-side costs are the usual per-kg sample prices. No retailer page was read.

## Shipped (craving: swaps)
sushi: vegetarian sushi (Cook). acai bowl: smoothie bowl (Cook). meat pie: healthy sausage roll. Chiko Roll-style fried roll: healthy sausage roll, san choy bow. cheese toastie: pizza scrolls. blueberry muffin (cafe): banana bread slice, oat and banana muffin. fruit smoothie: banana-blueberry and strawberry smoothies. muesli bar: carrot-date-oat biscuit, spiced nuts. mac and cheese: creamy vegetable pasta. cafe banana bread: banana bread slice, oat and banana muffin. spaghetti bolognese: spaghetti pomodoro. chocolate cake: banana bread slice, carrot-date-oat biscuit.

The generator can only compare swaps whose destination is in the cultural file; for the two existing alternatives (oat and banana muffin 800 kJ, 9 g sugars, $0.70; spaghetti pomodoro 1800 kJ, 9 g, $1.30) the same rule was applied by hand and both pass.

## Dropped, not tuned
- Dim sims: the only swap (san choy bow) is worse on total sugars by more than 5 g (generator guard), so the craving was removed.
- Lamington and potato gems (with the smashed-potato swap food): no Pixabay photo shows the exact food (the closest were a layered coconut cake and a rosti-style hash brown).
- Vegetable shepherd's pie as a meat pie swap: sugars 15.8 g against 0.9 g, over the 5 g guard (the swap used instead is the healthy sausage roll).
- Chicken schnitzel, chicken parmigiana and chicken wings: no credited baked recipe and no row for wings/breadcrumbs/mozzarella; a pub parmigiana is also above the $15 sample-price ceiling.
- Iced coffee, matcha latte, popcorn, hot dog / sausage sizzle: no AFCD row in the file and no recipe source with ingredient quantities.
- Hawaiian pizza, donuts, pies in general: already covered by pizza, the doughnut craving and the meat pie.

## Estimates to sanity-check
Serve weights and prices of all twelve takeaway sides; the stand-ins (frozen blueberries for acai, bread roll for sliced bread, spring roll row for a Chiko Roll, plain vinegar for sushi vinegar). Takeaway estimates leave out sauces, so their sugars are low.
