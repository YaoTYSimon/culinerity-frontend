# Cravings batch 8 (2026-12-06)

Nine more cravings on the same engine as batches 3 to 7 (`2026-10-27-cultural-food.json`, then `npm run build:cultural` and `npm run build:recipes`; the recipes file only gained the new ingredient rows because no new Cook recipe was added).

## Sources and licences
- Nutrition: AFCD Release 3 (FSANZ, CC BY 4.0). The official "Nutrient profiles" workbook (foodstandards.gov.au, `AFCD Release 3 - Nutrient profiles.xlsx`, 2.1 MB) was downloaded into a new scratch directory outside the repo and never committed. Ten new rows were read from sheet "All solids & liquids per 100 g" (checked 2026-12-06), by code and by script rather than retyped: white bread toasted F001541, Vegemite F008785, canned spaghetti in tomato and cheese sauce F008737, crumpet toasted F003313, plain salted potato crisps F007193, jelly lollies F005236, ice cream wafer cone F003095, chocolate brownie without nuts F008273, caramel slice F008278, baked filo pastry F006496. Energy is "with dietary fibre, equated" (kJ), plus protein, total fibre, total sugars and sodium, as for every earlier row. Baklava has no AFCD row of its own, so it is built from filo, walnuts and honey (author estimate, labelled).
- Swaps: only foods already in the file. Recipe-credited foods used (Health and Wellbeing Queensland, licence assumed CC BY 4.0, ingredient lists only; Wikibooks for Anzac biscuits): pizza scrolls, mini omelettes, avocado-salsa pita chips, creamy vegetable pasta, spinach egg roll-ups, banana bread slice, banana-blueberry pikelets, spiced mixed nuts, chicken-veg nuggets, carrot-date-oat biscuit, tropical frozen yoghurt bites, Anzac biscuits, two smoothies. A test checks each craving has at least one credited swap.
- Photos: Pixabay (Pixabay Content Licence, API, small 640 px versions only), chosen by the author and each looked at before use; creators and page links in `src/assets/photos/credits.ts`. Seven new files (about 467 kB, cropped square): crumpets, potato crisps, lollies, baklava, ice cream cone, brownie, caramel slice.
- Prices are author-labelled sample estimates (`isSample`, same `priceBasis` wording as before); no retailer page was read. Rankings: none claimed.

## Shipped (craving: swaps)
Vegemite toast: pizza scrolls, mini omelettes, avocado-salsa pita chips. spaghetti on toast: pizza scrolls, mini omelettes, creamy vegetable pasta, spinach egg roll-ups. crumpets: banana bread slice, banana-blueberry pikelets, mini omelettes, pizza scrolls. potato crisps: avocado-salsa pita chips, spiced mixed nuts, chicken-veg nuggets. lollies: carrot-date-oat biscuit, tropical frozen yoghurt bites, banana bread slice, strawberry-yoghurt smoothie. baklava: banana bread slice, carrot-date-oat biscuit, Anzac biscuits, tropical frozen yoghurt bites. ice cream cone: tropical frozen yoghurt bites, strawberry-yoghurt and banana-blueberry smoothies, carrot-date-oat biscuit. brownie: banana bread slice, carrot-date-oat biscuit, Anzac biscuits, banana-blueberry pikelets. caramel slice: banana bread slice, carrot-date-oat biscuit, tropical frozen yoghurt bites, banana-blueberry pikelets.

Computed serve figures (kJ, total sugars g): Vegemite toast 1210, 2.7; spaghetti on toast 1614, 11.4; crumpets 1353, 9.9; potato crisps 963, 0.4; lollies 756, 27.2; baklava 1076, 15.4; ice cream cone 860, 16.8; brownie 1388, 29.0; caramel slice 1670, 37.6.

Draft names were added for all 13 languages (machine-written, unreviewed like the rest).

## Dropped, not tuned
- Every candidate swap was checked with the generator's own rules first (not worse on two of kJ, sugars and price; not more than 10% more kJ or 5 g more sugars), and only passing ones were written. The generator rejected nothing in the final build.
- No AFCD row, so not added: samosa, Turkish delight, frozen yoghurt, potato cake or scallop (the only scallop rows are the shellfish).
- Already a craving or covered by one: meat pie and party pies (meat pie), dim sim (dumplings), kebab and doner (kebab, souvlaki), bubble tea, nachos, fried rice (Chinese-style takeaway, nasi goreng), butter chicken, ice cream (soft serve), fish and chips pieces, Tim Tams. Not re-added: jelly, cordial, chicken parmigiana (earlier notes).
- Photos: no honest photo for Vegemite toast (a buttered-toast picture tagged "fake" looked like a plastic food model and shows no Vegemite) or spaghetti on toast (only plain pasta dishes), so both are in `DRAWING_ONLY`. A stack of crumpets by tehzeebkazmii looked AI-generated or over-styled (same contributor rejected in batch 7) and was rejected for the plainer photo. A jar of pink jelly beans on white (black bars) was rejected for lollies; a pistachio cheese dessert tagged baklava was rejected because it is not baklava.

## Photo judgments
- Crumpets (istara 1385193): four plain toasted crumpets on a red plate, a home photo with no butter or honey, so it shows the item only.
- Potato crisps (10015389, 3738001): a close-up of flavoured crisps spilling from an open foil bag. Real-looking; the modelled row is plain salted.
- Lollies (Shirley810 171342): a pick-and-mix tray of gummies, snakes and sour strips. Real and matches the item; busy and very colourful.
- Baklava (Baklava7_de 4183184): walnut baklava on a metal tray among walnuts. Looks like an ordinary photo.
- Ice cream cone (StockSnap 926426): a hand holding a raspberry and cream gelato cone on a street. A real photo; it is gelato in a cone, not a Cornetto.
- Brownie (kreativekama 548591): a brownie slice with chocolate sauce drizzled over a white plate. A little styled and more dessert than cafe slice; flagged for a human look.
- Caramel slice (5671698 2640681): a stack of caramel slices (chocolate top, caramel, biscuit base). The source had black side bars, cropped off, so it is slightly enlarged. This is the pastry-case style slice.

## Estimates to sanity-check
Serve weights and prices of all nine items. Stand-ins: one white toasted bread row for any bread, one butter row for the spread, 5 g Vegemite per serve, one jelly lolly row for all lollies, one potato crisps row (plain salted) for all flavours, a 90 g scoop of vanilla ice cream plus 8 g wafer cone for a Cornetto or soft serve cone, one brownie row (no nuts) and one caramel slice row, and filo, walnuts and honey standing in for baklava (no syrup or butter counted, no pistachio). Baklava energy and sugars are likely low. Sodium for Vegemite toast is high because Vegemite is about 3,000 mg per 100 g, but the serve is small.

## Weak matches flagged for a human check
- Potato crisps swap to a pita chip recipe and nuts: the closest credited salty crunchy foods, not a like-for-like crisp.
- Lollies and baklava swap to baked sweet snacks, so the pairing is a lower-sugar sweet rather than another lolly.
- Crumpets, Vegemite toast and spaghetti on toast keywords overlap bacon-and-egg roll and cheese toastie searches only lightly (toast); a search for "toast" finds both new toast cravings.
