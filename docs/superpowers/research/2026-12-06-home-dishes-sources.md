# Home dishes sources (2026-12-06)

Checked 2026-12-05. The Wikibooks Cookbook is CC BY-SA 4.0 (each page footer: "Text is available under the Creative Commons Attribution-ShareAlike License"). We take only the ingredient list (facts), set our own weights, and write the method ourselves; each recipe page credits the source and licence.

| Dish | Page | Last edited (per page) | Used |
|---|---|---|---|
| Shakshuka (`shakshuka`, Lebanese and Levantine) | https://en.wikibooks.org/wiki/Cookbook:Shakshuka | 6 May 2026 | eggs, tinned tomatoes, onion, red capsicum, garlic, olive oil, cumin, paprika, feta (optional). Left out: smoked paprika, cayenne, herbs (no row or price). |
| Congee (`congee`, Chinese) | https://en.wikibooks.org/wiki/Cookbook:Congee | 6 August 2025 | rice, water, ginger, spring onion, soy sauce, sesame oil. Left out: coriander, sesame seeds. |
| Egg fried rice (`egg-and-veg-fried-rice`, Chinese) | https://en.wikibooks.org/wiki/Cookbook:Fried_Rice | 13 July 2025 | rice, egg, peas, carrot, spring onion, oil, soy sauce. The page gives no quantities; ours are our own. |

Not shipped: jollof rice (Cookbook:Jollof Rice read, CC BY-SA 4.0; no West African tradition in the data, stock cubes and curry powder have no row), pho, laksa, dolmades. Cookbook:Egg_Fried_Rice and Cookbook:Misir_Wat returned 404.

Photo: Pixabay 6238787 (user oraswet), Pixabay Content Licence, cropped square, credited in `src/assets/photos/credits.ts`. The Pixabay search for congee found only a dark sweet porridge: rejected, drawn icon used.

Prices: sample estimates from the existing price table; no retailer prices. Sample costs per serve: shakshuka about $1.67, congee about $0.47, egg fried rice about $1.10. A food-safety or dietitian review is still recommended.

## Round 2 (checked 2026-12-06)

Added: phở gà, laksa, dolmades, jollof rice, githeri and Drover's damper. Process: research JSON (`2026-10-29-pantry-recipes.json`) then `npm run build:recipes`; no generated file was edited by hand.

### Licences (each read on 2026-12-06)
- **Wikibooks Cookbook, CC BY-SA 4.0.** The Wikibooks API (`action=query&meta=siteinfo&siprop=rightsinfo`) returns "Creative Commons Attribution-Share Alike 4.0" (https://creativecommons.org/licenses/by-sa/4.0/deed.en); each page footer says "Text is available under the Creative Commons Attribution-ShareAlike License". Only the ingredient list (facts) is taken; weights and method are ours; each recipe page credits the source and licence ("Method written by us.").
- **Wikipedia, CC BY-SA 4.0** (same API check). Used for laksa only, because Wikibooks has no laksa page (Cookbook:Laksa, Curry Laksa, Laksa Lemak, Assam Laksa, Singapore Laksa and Curry Mee all return no page). It is an encyclopedia article, not a recipe: we use only the usual ingredients it names (coconut milk, rice noodles, tofu, egg, bean sprouts, shallot, garlic, turmeric, chilli), no text. Say so if a stricter reading of "recipe source" is wanted; the dish can be dropped without touching anything else.
- **AFCD Release 3, CC BY 4.0** (FSANZ). The official workbook "AFCD Release 3 - Nutrient profiles.xlsx" (2.1 MB, https://www.foodstandards.gov.au/sites/default/files/2025-12/AFCD%20Release%203%20-%20Nutrient%20profiles.xlsx) was downloaded once to a scratch folder outside the repo (never committed) and read for the one new row.

| Dish (id, cuisine) | Source page | Last edited (per page) | Used |
|---|---|---|---|
| Phở gà (`pho-ga`, Vietnamese) | https://en.wikibooks.org/wiki/Cookbook:Ph%E1%BB%9F_G%C3%A0_(Vietnamese_Chicken_Noodle_Soup) | 21 June 2025 | chicken, ginger, onion, cinnamon, rice noodles, bean sprouts, spring onion (green onion), coriander (cilantro), soy sauce for fish sauce. Left out: star anise, fennel, cardamom, cloves, fish sauce, basil, lime, chilli, hoisin (no AFCD row or price here). Chicken drumstick is used for the whole chicken. |
| Laksa (`laksa-home`, Indonesian and Malaysian) | https://en.wikipedia.org/wiki/Laksa | 8 October 2026 | coconut milk, rice noodles, tofu, egg, bean sprouts, shallot, garlic, turmeric, chilli. Left out: coriander seed, candlenut, lemongrass, prawns, sambal. |
| Dolmades (`dolmades`, Greek) | https://en.wikibooks.org/wiki/Cookbook:Stuffed_Grape_Leaves | 12 April 2026 | vine leaves, rice, spring onion, dill, mint, parsley, lemon, oil (olive oil). Left out: turmeric, raisins. |
| Jollof rice (`jollof-rice`, West African) | https://en.wikibooks.org/wiki/Cookbook:Jollof_Rice | 25 October 2026 | rice, tomatoes, tomato paste, red peppers, hot peppers, onions, vegetable oil. Left out: seasoning cubes, chicken stock, curry powder, thyme. The page has an "Incomplete recipe" banner; its ingredient list was read in full. |
| Githeri (`githeri`, East African) | https://en.wikibooks.org/wiki/Cookbook:Githeri | 23 October 2026 | maize, kidney beans, onion, tomato, vegetable oil, garlic, carrot, green capsicum, turmeric. Tinned corn and beans replace dried. Also marked "Incomplete recipe". |
| Drover's damper (`drovers-damper`, Australian) | https://en.wikibooks.org/wiki/Cookbook:Drover%27s_Damper | 10 July 2025 | self-raising flour, salt, sugar, butter, milk. Baked in the oven, not a campfire. |

### New data rows
- Ingredient `vine-leaf-canned`: AFCD F009491 "Vine leaf, grape, canned" (kJ 254, protein 4.3 g, fibre 9.9 g, sugars 1.8 g, sodium 2853 mg per 100 g).
- Sample prices (new rows, sample estimates, not observed, no retailer): vine leaves $24/kg (a 250 g jar of leaves in brine at about $6) and lemon $7/kg, in line with comparable rows (olives $14, tomato $6, capsicum $9). Everything else uses the existing sample price table. Sample costs per serve are checked by a test to be at most $4.00.
- Tradition `west-african` ("West African", note "Nigerian, Ghanaian, Senegalese") added to the cultural research JSON and `npm run build:cultural` rerun; 21 to 22 traditions.

### Not shipped, and why
- **Pacific and Maori.** No freely reusable Pacific or Maori recipe page was found. Wikibooks has no Cookbook page for palusami, oka, boil-up, rewena or similar (all checked, missing); its "Pacific recipes" categories hold Hawaiian dishes (loco moco, haupia) and Pakeha New Zealand dishes (pavlova, lamingtons, Anzac biscuits), which would misrepresent the "Pacific and Māori" cuisine. The Pacific Community taro booklet is a 5.6 MB PDF and was not downloaded (mobile data). The Heart Foundation NZ palusami page is a health charity page with no licence found. No pill is offered.
- **Beef pho.** Beef strips have no sample price; chicken pho (phở gà) is shipped instead and is named as such.
- **Pikelets** (Wikibooks) use yeast and a different method; **ugali** needs a maize meal row and price; **Ethiopian misir wat** and **sukuma wiki** pages do not exist on Wikibooks. Not added.
- Anzac biscuits stay an everyday swap recipe (no tradition tag), so Australian has the one dish.

### Photos
Pixabay Content Licence, cropped square, credited in `src/assets/photos/credits.ts`: `pho-ga` (6729005, Vu_Pham, a chicken pho), `dolmades` (3850206, laythgrfx), `jollof-rice` (5230259, adeoyebaba; a tray of red tomato rice tagged "African food", not jollof by name, so the credit says so). Laksa reuses the existing laksa photo (shows prawns the recipe does not have). Githeri and Drover's damper have no honest Pixabay photo (only coffee beans and sliced bread) and keep their drawn icons.

### Sample costs per serve
phở gà about $2.57, laksa about $2.83, dolmades about $1.38, jollof rice about $1.10, githeri about $1.32, Drover's damper about $0.22 (sample estimates; the app computes and prints them). A food-safety or dietitian review is still recommended, and the 13-language names are machine drafts, unreviewed.
