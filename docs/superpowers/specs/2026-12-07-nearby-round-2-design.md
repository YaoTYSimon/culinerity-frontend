# Nearby, round 2 (addendum to the price groups spec)

Date: 2026-12-07. Branch `feature/nearby-round-2`. No new dependency, no network use beyond what Nearby already does.

## 1. Clustering on the map (`packages/core/src/map/cluster.ts`)
Marks are bucketed in a grid of about 48 screen px; a bucket with two or more becomes a round bubble with the count, and a bubble absorbs anything closer than 44 px, so bubbles never overlap each other. The bubble carries the mark (shape and colour) of the cheapest known group inside it and says that group in words in its name. Tapping it zooms to its places. At the closest zoom nothing is clustered; places sharing one point fan out. Food support marks are never put in a bubble and are drawn on top, at every zoom. The picked mark stays single. The list stays the accessible source of truth.

## 2. Price pills
A row of round toggle pills (mark, word, count) above map and list, plus All. With All, one tap shows only that group; further taps add or remove groups; removing the last one (or picking all) is All again. A pressed pill is a picked group. State is the existing `filter.price` (empty means all); the Price pills inside Filters read and write the same state with the same rule, ticked meaning picked. (Changed 2026-12-07 when the liquor register was merged; before, a tap hid a group.) Counts are the places of each group the page would list under the other filters, across every tier (checked, not checked, council census, liquor register), so "N shown of M" is exact. The range rule (10 km fallback) is applied before the price pills.

## 3. Follow me
Opt-in round button on the map, using `watchPosition`. While on, "You" and the distances move; a new position is taken only after about 50 m. It stops on Stop, on leaving Nearby, when the tab is hidden, and when another starting point is chosen. The followed position is in memory only (rounded to about 10 m) and **never causes a request**: the not-checked cells stay those of the chosen starting point, and a line says so after about 1.5 km. The map keeps its zoom and only pans when You would leave it. List paging does not reset and focus is not moved.

## 4. Chains anywhere in the name
Brand at the start: as before, now also rejecting pharmacy, station-underpass and similar wording. Brand later in the name: only when every other word is a suburb (from the bundled table) or a plain place word, with at least one suburb. "Rosebud KFC" matches; "Ramen Subway" and "... korean foods KFC" do not.

## 5. Diet Any / All
With two or more diets picked, a small Any / All switch appears (default Any). All needs each picked diet, from the page or the name. Memory only.
