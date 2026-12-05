import type { Profile } from '../domain/types';
import { fitsProfile } from '../food/rules';
import { recipeCostPerServeCents } from '../pantry/match';
import { allRecipes, priceTable } from '../recipes/source';
import type { Services } from '../services/container';
import { swapService } from '../services/swapService';
import { toCents } from '../whatif/units';
import type { PlanOption } from './plan';

/**
 * Every sample-priced swap and meal the app knows, as plan options: swaps from the existing swap ranking (which
 * already applies food rules, allergies and traditions), meals from the recipe cost maths. One entry per id
 * (a swap wins over the recipe of the same id). A source that fails just leaves its items out; never rejects.
 */
export async function paydayOptions(services: Services, profile: Profile): Promise<PlanOption[]> {
  const svc = swapService(services);
  const cravings = services.catalogue.allCravings();
  const results = await Promise.all(cravings.map((c) => svc.getSwaps(c.id, profile).catch(() => [])));
  const out = new Map<string, PlanOption>();
  for (const ranked of results) {
    for (const r of ranked) {
      const alt = r.candidate.alternative;
      if (r.cost === null || out.has(alt.id)) continue;
      out.set(alt.id, { id: alt.id, kind: 'swap', name: alt.name, costCents: toCents(r.cost) });
    }
  }
  const prices = priceTable();
  for (const recipe of allRecipes()) {
    if (out.has(recipe.id) || fitsProfile(recipe.info, profile.foodProfile) === 'out') continue;
    const cost = recipeCostPerServeCents(recipe, prices);
    if (cost !== null) out.set(recipe.id, { id: recipe.id, kind: 'meal', name: recipe.name, costCents: cost });
  }
  return [...out.values()];
}
