import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { allRecipes, homeCuisines, priceTable, recipeCostPerServeCents, type Profile } from '@culinerity/core';
import { HomeDishesView } from './HomeDishesView';
import { GROUPS } from './Menu';

const show = (profile: Profile = {}) => {
  const user = userEvent.setup();
  render(<HomeDishesView profile={profile} />);
  return user;
};

describe('Home dishes', () => {
  it('has one h1 and one round pill for each cuisine that has data', () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Home dishes' })).toHaveFocus();
    const pills = within(screen.getByRole('region', { name: 'Pick a cuisine' })).getAllByRole('button');
    expect(pills).toHaveLength(homeCuisines().length);
    expect(screen.getByRole('button', { name: 'Vietnamese' })).toBeInTheDocument();
    for (const name of ['West African', 'East African', 'Australian home cooking']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pacific/ })).toBeNull();
  });

  it('goes cuisine, dish, recipe with the sample cost per serve and where to buy', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'Lebanese and Levantine' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Lebanese and Levantine' })).toBeInTheDocument();
    const cost = recipeCostPerServeCents(allRecipes().find((r) => r.id === 'shakshuka')!, priceTable())!;
    expect(screen.getAllByText(`About $${(cost / 100).toFixed(2)} a serve (sample data)`).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Shakshuka' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Shakshuka' })).toBeInTheDocument();
    expect(screen.getByText('Where to buy: a supermarket, a local grocer or a market.')).toBeInTheDocument();
    expect(screen.getByText(/Ingredient list from "Cookbook:Shakshuka".*CC BY-SA 4\.0\. Method written by us\./)).toBeInTheDocument();
    expect(screen.queryByText(/missing/i)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Back to recipes' }));
    expect(screen.getByRole('button', { name: 'Shakshuka' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'All cuisines' }));
    expect(screen.getByRole('button', { name: 'Lebanese and Levantine' })).toHaveFocus();
  });

  it('opens jollof rice from West African with its sample cost and the Wikibooks credit', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'West African' }));
    const cost = recipeCostPerServeCents(allRecipes().find((r) => r.id === 'jollof-rice')!, priceTable())!;
    expect(screen.getAllByText(`About $${(cost / 100).toFixed(2)} a serve (sample data)`).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Jollof rice' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Jollof rice' })).toBeInTheDocument();
    expect(screen.getByText(/Ingredient list from "Cookbook:Jollof Rice".*CC BY-SA 4\.0\. Method written by us\./)).toBeInTheDocument();
  });

  it('shows the new dishes under their cuisines, with chicken pho hidden for a vegetarian', async () => {
    const food = { traditions: [], rules: ['vegetarian' as const], allergies: [], occasions: [], dismissed: [] };
    const user = show({ foodProfile: food });
    await user.click(screen.getByRole('button', { name: 'Vietnamese' }));
    expect(screen.queryByRole('button', { name: /Phở gà/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'All cuisines' }));
    await user.click(screen.getByRole('button', { name: 'Greek' }));
    expect(screen.getByRole('button', { name: /Dolmades/ })).toBeInTheDocument();
  });

  it("hides dishes that break the person's food rules", async () => {
    const food = { traditions: [], rules: ['vegetarian' as const], allergies: [], occasions: [], dismissed: [] };
    const user = show({ foodProfile: food });
    await user.click(screen.getByRole('button', { name: 'Filipino' }));
    expect(screen.queryByRole('button', { name: 'Vinegar and garlic chicken' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Eggplant omelette' })).toBeInTheDocument();
  });

  it('is in the Food group of the Menu', () => {
    expect(GROUPS.find((g) => g.id === 'food')!.items.map((i) => i.to)).toContain('homedishes');
  });

  it('has no cheap-food shaming words', () => {
    const { container } = render(<HomeDishesView profile={{}} />);
    expect(container.textContent ?? '').not.toMatch(/\bcheap\b|\bpoor\b|\bbroke\b|\bdesperate\b/i);
  });
});
