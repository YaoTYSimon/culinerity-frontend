# Review findings, 7 December 2026

Scope: `git diff 423f048..69709bd` (liquor licence register tier, Nearby round 2, filters on "Where to get it",
Nearby top tidy and uncapped map, food support places on "Free food near you"). Generated data was spot-checked.
"Open today" was run over all 175 food support places for 7 to 13, 25 and 28 December 2026, 2 and 18 January 2027.

## Fixed (failing test first)

| Severity | Problem | Fix |
| --- | --- | --- |
| High | Port Phillip Community Group (Share the Food) showed open every weekday. Its hours are only when a support worker answers the phone, and it has no walk-in times. | A clause that starts with a phone number is not opening hours. |
| High | Eastern Food Rescue's staffed daily market showed open on 25 and 28 December and 2 January, only because it lists all seven days. It gives no holiday dates. | At Christmas and on public holidays, hours must say 24 hours, 24/7, 365 days, every day or name public holidays. |
| High | Moving public holidays (Labour Day, Easter, King's Birthday, Cup Day) showed weekly places open, including some that say "closed public holidays". | All Victorian public holidays now use the same rule. The moving dates are a 2027 table. |
| Medium | The Shak (Mill Park) and RBCares (Rowville) showed open in December although their notes warn of a Christmas break. | Such a note means not shown as open in December and January. |
| Medium | Olive Way (Thursday) and Salvation Army Ferntree Gully (Tuesday) showed open on days that offer only a cup of tea. | Cuppa-only days are not food days. |
| Low | "Where to get it" showed both registers without their CC BY 4.0 line. | Each register group ends with its source and licence line. |

## Not fixed

Labels and copy (the first two need a decision, and `FreeFoodView.tsx` was being changed by someone else):

1. Medium. "Free food near you" holds 175 places: 65 state they are free, 10 state a charge (shown "Low cost") and
   100 do not state a cost (no cost word on the row). The heading says more than the data does. Some listed places
   ask $10 to $20 (Nourishing Neighbours, El Rahman).
2. Medium. "Holiday closures we know of are marked." The Shak and RBCares break warnings are only in the details
   note, not in a notice. Adding dated notices in the research JSON would fix this.
3. Low. "Open today" includes appointment-only and referral-only places, and ignores the time of day. The line
   "From listed hours only. Call first." and the row's hours are the only warning.
4. Low. In January many places are shown open from weekly hours although their notes say Christmas dates are unknown
   (66 places on 18 January 2027).
5. Low. The follow-me "far" message names only the not-checked places; the liquor register is also not reloaded.
6. Low. The Nearby count adds checked, not-checked and register places into one number; the split is behind a tap.

Maintenance:

7. The 2027 moving holiday table in `openToday.ts` needs 2028 dates. The AFL Grand Final eve date (24 September 2027)
   is an expectation, not a gazetted date.
8. Places whose hours say "closed during school holidays" are never shown open, even in term. This is deliberate caution.

Map and attribution:

9. Low. With no caps, the closest clustered zoom in the CBD keeps about 300 count bubbles and 650 marks in the page,
   including off-screen ones, and off-screen bubbles and checked marks can take keyboard focus. Clustering itself took
   16 ms or less for 4,626 places on this Mac; drawing time on a slow phone was not measured.
10. Low. The map view names the tiers in its key but shows no licence line there; credits are in the list view and on
    the policy page. The map outline (Vicmap) credit is not in the policy page's "Places data credits".

## Checked with no problem found

- Privacy: no storage, logging or URL use of position, diet or filters was found. Cell requests use the chosen
  starting point only, never the followed position. Maps and report links carry the place only. The watch is cleared on
  Stop, on a new or cleared starting point, on hiding the tab, on page hide, on leaving the view and on refusal.
- "Free" on a row appears only where the source states it. Names saying halal are labelled "not checked".
- Register tiers are labelled "may have closed" and never "checked". Licensee names are not in the spot-checked shard.
- Chain matching after a locality changed only "Rosebud KFC" in the shipped cell data.
