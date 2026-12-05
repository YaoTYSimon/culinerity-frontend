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
    expect(screen.queryByRole('button', { name: /African|Pacific|Australian/ })).toBeNull();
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
