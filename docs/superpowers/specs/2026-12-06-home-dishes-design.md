# Home dishes on a budget: design (2026-12-06)

## The ask
Pick a dish from your own cuisine (pho, jollof, dal) and see how to make it with supermarket or local grocer ingredients, with the cost per serve. It should carry culture and dignity.

## What already existed (audit)
- **Cultural cravings with swaps** (`2026-10-27-cultural-food.json`): 21 traditions, sourced foods and swaps with AFCD nutrition. Found by craving, not by cuisine; no "how to make it at home" browse.
- **Recipes with sample prices and cost per serve** (`2026-10-29-pantry-recipes.json`, `npm run build:recipes`): 48 own recipes plus swap recipes. 36 of the own recipes carry a `traditions` tag (Chinese, Filipino, Greek, Indian North and South, Italian, Lebanese and Levantine, Sri Lankan, Turkish, Vietnamese). Prices are sample estimates per kg (rounded to 10c); `recipeCostPerServeCents` and the recipe page already print "About $X a serve (sample data)".
- **Cook** and the recipe page: ranked by the pantry, so a person must first enter a pantry; no cuisine entry point, and ingredient lines say have or missing.
- **Meals that felt like home**: a log, not a source of recipes.

## The gap
1. No way in by cuisine: a person cannot start from "Vietnamese" and see dishes.
2. Recipes are only reachable through a pantry match, with have/missing words that do not fit someone just browsing.
3. No "where to buy" wording, and some well-known community dishes had no recipe (shakshuka, congee, fried rice).
4. No African, Pacific or Australian recipes: the data had none for those traditions, so they were not offered (round 2 below adds African and Australian; Pacific and Maori still has none).

## Design
- A **Home dishes** destination in Menu > Food (`homedishes` view, lazy loaded).
- Step 1: round image-first pills, one per tradition with at least one priced recipe (`homeCuisines()` in core, derived from the data, never a hand list). Step 2: the cuisine's dishes with blurb, time, cost per serve and a Vegetarian note only where the data says `yes`. Step 3: the existing `RecipePage` in a pantry-free mode (no have/missing words, no add button, "Where to buy: a supermarket, a local grocer or a market.").
- Food rules and allergies from the profile hide dishes that break them (`fitsProfile`); the choices are plain state; nothing is stored or sent.
- Costs: always "(sample data)", plus "Costs are sample estimates for Melbourne, not shelf prices." No retailer or brand prices.
- Wording: warm and plain; no "cheap food" language (a test checks).
- Photos: existing dish photos, one new honest Pixabay photo (shakshuka); congee has a drawn icon (no honest match).

## New dishes (generator process only)
Shakshuka, congee, egg fried rice. Each has a source record (Wikibooks Cookbook, CC BY-SA 4.0, checked 2026-12-05); only the ingredient list is taken as facts, weights and method are ours, credited on the page ("Method written by us."). Nutrition from AFCD Release 3 (CC BY 4.0) via existing ingredient rows; prices from the existing sample price table.

## Round 2 (2026-12-06): the dishes round 1 could not make
Same process (research JSON, `npm run build:recipes`, AFCD Release 3 nutrition, existing sample price table); sources and licences in `docs/superpowers/research/2026-12-06-home-dishes-sources.md`.
- New dishes (6): phở gà (Vietnamese), laksa (Indonesian and Malaysian), dolmades (Greek), jollof rice (West African), githeri (East African), Drover's damper (Australian). Each credits its Wikibooks Cookbook page (CC BY-SA 4.0, ingredient list as facts only, weights and method ours, "Method written by us."); laksa credits the Wikipedia article (CC BY-SA 4.0) because Wikibooks has no laksa page.
- New cuisine pills (3): West African, East African, Australian home cooking, each derived by `homeCuisines()` because it now has a priced recipe. Pacific and Maori still has no pill (no freely reusable source found).
- West African tradition: `west-african` ("West African", note "Nigerian, Ghanaian, Senegalese") is added to the cultural research JSON (`traditions`) and the cultural file regenerated with `npm run build:cultural`. My food's tradition list is derived from `traditions()`, so the setup option, its label (`tradition.west-african`, all 13 languages) and the My food and Home dishes counts follow with no UI change; `cultural.test.ts` now expects 22.
- Data: one new ingredient row (`vine-leaf-canned`, AFCD F009491) and two sample price rows (vine leaves, lemon), stated as estimates in the data and the sources note. Names of the six dishes in all 13 languages (machine drafts, unreviewed).
- Photos: three Pixabay photos (phở gà, dolmades, jollof-rice); laksa reuses the existing laksa photo; githeri and damper keep drawn icons (`DRAWING_ONLY`).
- Not shipped: beef pho (no beef-strip price; chicken pho instead), a Pacific and Maori dish (no reusable source), and the flavourings with no AFCD row or price (star anise, fish sauce, seasoning cubes, thyme, curry powder).

## Where next
Pacific and Maori: a licensed source (a community or government recipe with a clear reuse licence) plus a taro or kumara row. Beef pho needs a beef-strip price. Native-speaker review of the 13-language names.

## Tests
`homeDishes.test.ts` (core; includes the new dishes, their credits, source dates and the vine leaf row), `cultural.test.ts` (22 traditions), `HomeDishesView.test.tsx`, `homeDishesPrivacy.test.tsx`, plus the existing i18n, Menu, photos and recipe generator tests.
