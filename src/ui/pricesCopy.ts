// Exact strings for My prices. Short on the page; the long wording sits in the disclosures.
export const TITLE = 'My prices';
export const INTRO = 'Log what you pay. See where it was cheapest.';
export const LABEL = 'Your entries, not live prices';
export const EMPTY = 'Nothing logged yet.';
export const ADD = 'Add a price';
export const SAVE = 'Save';
export const CANCEL = 'Cancel';
export const BASKET = 'Basket';
export const BASKET_NOTE = 'Each item at the lowest price you logged';
export const CHEAPEST = 'Cheapest';
export const ABOUT = 'About these prices';
export const ABOUT_LINES = [
  'Every price here is one you typed in. We do not scrape, copy or look up prices from Coles, Woolworths, Aldi, IGA or any other shop or app.',
  'The cheapest store is worked out only from your own entries, so it is only as good as what you logged. Shops change prices and run specials all the time.',
  'Everything stays on this device, in your profile, and is never sent anywhere. Clearing your browser data removes it.',
];
export const CPI_TITLE = 'Food prices, nationally';
export const CPI_ABOUT = 'About the food price trend';
export const CPI_LINES = [
  'This is the official Australian Bureau of Statistics Consumer Price Index for food and non-alcoholic beverages: the change over 12 months, by month.',
  'It shows how food prices moved across a whole city. It does not tell you the price of any item or store.',
];
export const NO_OPEN_PRICES = 'Open Prices by Open Food Facts was checked and not used: too little Australian data and an unconfirmed licence.';

export const statusSaved = (item: string, price: string, store: string): string => `Saved: ${item}, ${price}, ${store}.`;
export const statusRemoved = (item: string): string => `Removed ${item}.`;
export const ERR_ITEM = 'Add an item.';
export const ERR_PRICE = 'Enter a price in dollars, above zero.';
export const ERR_DAY = 'Choose a day up to today.';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Oct 2026" from "2026-10". */
export const monthLabel = (m: string): string => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
/** "5 Dec 2026" from "2026-12-05". */
export const longDay = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
