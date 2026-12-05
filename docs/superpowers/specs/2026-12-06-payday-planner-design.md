# Payday gap planner: Design

Written 2026-12-06 for the request: "Payday gap planner. Enter the days until next pay and the money left, and get a plan that makes it last. Your simulator could run this behind the scenes."

## What it is

Menu > Money > **Until payday**. Two inputs: days until the next pay (whole days, 1 to 28) and the money left now (dollars, up to the existing one-off limit of $100,000). The screen answers with:

1. **A per-day amount**: money left divided by days, rounded down to the cent (`floor`, so the plan never promises a cent that is not there). Shown on a round plate whose rim is split into one dot per day (day-dots), with the number in the middle and the whole sum in words for screen readers.
2. **What fits under it**: sample-priced swaps and meals from the app's own data, cheapest first, each with its sample price and how many a day fit (capped at 3). Nothing is invented: swaps come from the existing swap ranking (`swapService`, which already applies the person's food rules, allergies and traditions) and meals from the recipe cost maths (`recipeCostPerServeCents` over the sample ingredient prices, hidden when a recipe breaks a rule). Every price is labelled a sample estimate.
3. **When it cannot stretch**: if the per-day amount is below the cheapest option (or the money is $0), the screen says so kindly, with no lecture, and offers one link to Nearby free food (Food support).

## Rules

- On-device only. Arithmetic is integer cents in `packages/core/src/payday` (platform-free). No request, no storage until the person presses "Remember these numbers", never in a URL, title or log.
- The "simulator" is the existing deterministic what-if/budget toolkit: `parseMoney`, `toCents`, `formatCents`, `LIMITS`, `swapService`, `recipeCostPerServeCents`, `fitsProfile`. No new maths is copied; no AI, model or network.
- Inputs above a limit are refused with a plain message, never clamped.
- Optional memory: `Profile.paydayLast = { days, dollars }`, sanitised in `sanitizeProfile` like the other profile fields, written only on the explicit button and removed by "Forget". Plain, not secret, device-only.
- No streaks, targets, scores, shame or "you should". Copy is few words; the working sits in a closed "How we worked this out" disclosure; one short safety line (sample prices, general information, not advice).

## Design

Plate design system: round pills and a round plate, no cards, chips, hairlines or shadows. Input fields use the shared `INPUT_CLASS`. Targets 44 px, labelled inputs, `aria-describedby` for hints and errors, an `aria-live` result region, keyboard-only use. RTL via logical classes. All strings in the typed `en.ts` catalogue (`payday.*`) and the 13 draft language files.

## Tests

Core: parsing and limits, per-day maths (remainders, 1 day, 28 days, maximum), fitting and short statuses, option gathering with food rules. View: labelled inputs, refusal messages, result, short state with the Food support link, remember/forget, keyboard. Privacy (as `whatIfPrivacy.test.tsx`): no requests, storage untouched until saved, nothing in URL, title or logs. Menu, views and hardcoded-English tests extend automatically.
