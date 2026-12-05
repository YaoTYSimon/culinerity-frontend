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
4. No African, Pacific or Australian recipes: the data has none for those traditions, so they are not offered.

## Design
- A **Home dishes** destination in Menu > Food (`homedishes` view, lazy loaded).
- Step 1: round image-first pills, one per tradition with at least one priced recipe (`homeCuisines()` in core, derived from the data, never a hand list). Step 2: the cuisine's dishes with blurb, time, cost per serve and a Vegetarian note only where the data says `yes`. Step 3: the existing `RecipePage` in a pantry-free mode (no have/missing words, no add button, "Where to buy: a supermarket, a local grocer or a market.").
- Food rules and allergies from the profile hide dishes that break them (`fitsProfile`); the choices are plain state; nothing is stored or sent.
- Costs: always "(sample data)", plus "Costs are sample estimates for Melbourne, not shelf prices." No retailer or brand prices.
- Wording: warm and plain; no "cheap food" language (a test checks).
- Photos: existing dish photos, one new honest Pixabay photo (shakshuka); congee has a drawn icon (no honest match).

## New dishes (generator process only)
Shakshuka, congee, egg fried rice. Each has a source record (Wikibooks Cookbook, CC BY-SA 4.0, checked 2026-12-05); only the ingredient list is taken as facts, weights and method are ours, credited on the page ("Method written by us."). Nutrition from AFCD Release 3 (CC BY 4.0) via existing ingredient rows; prices from the existing sample price table.

## Not done, and why
Jollof rice (the cultural data has no West African tradition, and adding one changes the My food setup and its counts), pho, laksa and dolmades (several ingredients have no AFCD row or price), and African, Pacific and Australian pills (no data). They need new traditions and ingredient rows from the AFCD workbook first.

## Tests
`homeDishes.test.ts` (core), `HomeDishesView.test.tsx`, `homeDishesPrivacy.test.tsx`, plus the existing i18n, Menu, photos and recipe generator tests.
