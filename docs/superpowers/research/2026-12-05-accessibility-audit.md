# Accessibility audit, 2026-12-05

A WCAG 2.2 AA oriented check of Culinerity. This records what was tested and what was found. It is **not** a conformance claim and no one has audited it independently. The public version is the Accessibility statement (Data and policy, foot of the page).

## Method

- Real Chrome driven by Playwright (the Playwright library from the npx cache, system Chrome, the app on its own Vite server). `axe-core` is not in `node_modules` and nothing was installed, so there is no axe run.
- An in-page script ran on every screen. It checked: sideways scroll, visible interactive elements under 44 px (24 px for inline links), buttons, links and inputs with no accessible name, `svg role="img"` with no name, images without `alt`, unlabelled fields, duplicate ids, the number of visible `h1`s, and computed text contrast (text colour against the effective background, 4.5:1, or 3:1 for large text).
- Screens: the first-run start screen (create profile or guest) with its language list open, then every one of the 17 Menu destinations (Home, Swaps, Check-in, My week, Budget, My prices, What if, Trade-offs, Cook, My pantry, My food, Meals, Food safety, Nearby, Food support, Welcome, Data and policy, including the food access heatmap), plus the Menu open.
- Languages: English, Arabic (rtl) and Vietnamese. Widths: 390 px and 1280 px.
- Themes: all nine, at 390 px, on the start screen, the Menu, Check-in, Nearby, Data and policy, My prices, Cook and Budget (computed text contrast), plus the arithmetic contrast tests (`scripts/contrast.mjs`, `src/theme/contrast.test.ts`).
- Keyboard: tab order and a visible ring on 14 consecutive stops, Escape on the Menu and the language list, focus return, focus after choosing a destination.
- Reduced motion: emulated `prefers-reduced-motion: reduce`, then every element's computed transition and animation.
- Zoom: 200% and 400% simulated as 640 px and 320 px wide viewports, on the swaps page, the Menu, Nearby, Data and policy, My prices and Cook.
- Names: the accessibility tree and `aria-label`s of the SVG on Data and policy (share dials, heatmap), My prices (price line) and Check-in. The Nearby map only appears once a location or address is given; it was checked by reading its source and its unit tests, not rendered here.

## Found and fixed

| # | Finding | WCAG | Fix |
|---|---------|------|-----|
| 1 | Tapping a Dock item (Home, Nearby, Budget, Cook) with the Menu open changed the page but left the Menu panel covering it. | 2.4.3, 3.2.2, usability | The shell (`App`) now owns which header panel is open and closes it on every navigation. |
| 2 | The language list and the Menu could be open together, drawn over each other (the language pills sat on top of the Menu). | 1.4.10, 2.4.3 | One panel at a time: opening either closes the other (`Header` `panel`, `LanguageSwitcher` is controllable). |
| 3 | Contrast tests covered text on every theme but named the focus ring only indirectly. | 1.4.11, 2.4.7 | `scripts/contrast.mjs` now also has explicit rows: focus ring (ink) against bg and against surface, and the selected accent control against surface. A test checks that the Dock, Menu, language switcher and `PillButton` use the shared `focus-ring` utility. |

Tests: `src/ui/panels.test.tsx`, `src/focusRing.test.ts`, `src/theme/contrast.test.ts` (via the script).

## Found, not fixed

- **Photo credit and data credit links are 16 px tall** (a long list inside the closed "Photo credits" disclosure, one line per photo, and the Hebcal link in the footer). They sit in sentences ("title by creator, licence"), which is the inline exception in 2.5.8 Target Size (Minimum), but each is its own line and a person on a phone will find them hard to hit. A judgement call: left as is for now; the fix is padding or a taller line box.
- **Helpline numbers in Trade-offs and "ABS page" in My prices** are 18 px tall inline links in a sentence (same inline exception).
- **Not axe-checked.** The checks above are the author's own script and are not a substitute for axe or for a human review.
- **Nearby map** not rendered in this run (needs a location or address).

## Passed in these runs

- No horizontal scroll at 390 px, 1280 px, or at 200% and 400% zoom on the pages checked.
- No visible interactive element under 44 px apart from the credit and in-sentence links above, the visually hidden skip link (it grows on focus) and nothing else, in English, Arabic or Vietnamese.
- No unnamed button, link, field or `role="img"` SVG; no image without `alt`; no duplicate ids; one `h1` on every screen.
- No computed text contrast failure on any of the nine themes on the screens listed.
- Reduced motion: no element had a transition or animation duration when the preference was on.
- Escape closes the Menu and the language list and returns focus to their buttons; choosing a destination moves focus to the page heading.
- The heatmap does not rely on colour alone: the value is printed on the map, the legend is text, and the ranked list below carries every figure.

## Not tested

- Real screen readers (VoiceOver, NVDA, TalkBack) and people who use assistive technology.
- Real phones, Safari, Firefox, forced-colours or high-contrast modes, printing.
- Translations: they are unreviewed drafts. Only Arabic and Vietnamese were laid out and checked; the other languages were not.
- Cognitive load, plain-language reading level, and timing of any kind.

## Suggested next

1. Run axe (or Lighthouse) once it is allowed as a dev dependency.
2. Test with a screen reader on the Menu, Check-in and Nearby, then with real users.
3. Give credit links a 24 px line box.
4. Have each language checked by a named speaker (also lifts the draft banner).
