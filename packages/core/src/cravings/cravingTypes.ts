/** The types the home screen groups cravings by. Order is the pill order. */
export const CRAVING_TYPES = [
  { id: 'fast-food', label: 'Fast food' },
  { id: 'sweet', label: 'Sweet' },
  { id: 'salty-crunchy', label: 'Salty and crunchy' },
  { id: 'hot-meals', label: 'Hot meals' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'bakery', label: 'Bakery' },
] as const;

export type CravingTypeId = (typeof CRAVING_TYPES)[number]['id'];

/**
 * Every craving id to exactly one type. Explicit on purpose: a craving's `category` text does not map
 * one to one (a sausage roll is "fast food" but belongs with the bakery), and a test fails when an id
 * is missing here or stale, so a new craving cannot ship without a type.
 */
export const CRAVING_TYPE_OF: Readonly<Record<string, CravingTypeId>> = {
  burger: 'fast-food', pizza: 'fast-food', 'fried-chicken': 'fast-food', kebab: 'fast-food',
  'fish-and-chips': 'fast-food', 'tacos-burritos': 'fast-food', sushi: 'fast-food',
  'banh-mi': 'fast-food', gozleme: 'fast-food', pide: 'fast-food', 'roast-chicken-and-chips': 'fast-food', souvlaki: 'fast-food',
  'loaded-fries': 'fast-food', 'fish-burger': 'fast-food', 'hash-browns': 'salty-crunchy',
  bao: 'hot-meals', 'nasi-goreng': 'hot-meals', pho: 'hot-meals', 'hot-chocolate': 'drinks',
  lamington: 'bakery', 'cinnamon-scroll': 'bakery', 'custard-tart': 'bakery', 'curry-puffs': 'bakery',
  chocolate: 'sweet', 'anzac-biscuits': 'sweet', 'ice-cream': 'sweet', 'tim-tams': 'sweet', 'acai-bowl': 'sweet', 'muesli-bar': 'sweet',
  'hot-chips': 'salty-crunchy', nachos: 'salty-crunchy', 'chicken-nuggets': 'salty-crunchy', 'savoury-snacks': 'salty-crunchy', 'chiko-roll': 'salty-crunchy', 'spring-rolls': 'salty-crunchy',
  'instant-noodles': 'hot-meals', 'butter-chicken-jar-sauce': 'hot-meals', 'lasagne-frozen': 'hot-meals', 'chinese-takeaway': 'hot-meals',
  'pad-thai': 'hot-meals', 'takeaway-curry': 'hot-meals', 'creamy-pasta': 'hot-meals', 'bacon-and-egg-roll': 'hot-meals', 'cheese-toastie': 'hot-meals', 'mac-and-cheese': 'hot-meals', 'spaghetti-bolognese': 'hot-meals',
  laksa: 'hot-meals', dumplings: 'hot-meals',
  'hot-dog': 'fast-food', calamari: 'fast-food', 'chicken-wrap': 'fast-food', 'schnitzel-roll': 'fast-food', 'katsu-curry': 'hot-meals',
  'hot-cross-buns': 'bakery', 'apple-pie': 'bakery', 'jam-cream-biscuits': 'sweet', cheesecake: 'sweet', 'flavoured-milk': 'drinks',
  'iced-coffee': 'drinks', 'energy-drink': 'drinks', croissant: 'bakery', danish: 'bakery', bagel: 'bakery', ramen: 'hot-meals', popcorn: 'salty-crunchy',
  'vegemite-toast': 'hot-meals', 'spaghetti-on-toast': 'hot-meals', crumpets: 'bakery', 'potato-crisps': 'salty-crunchy', lollies: 'sweet', baklava: 'bakery', 'ice-cream-cone': 'sweet', brownie: 'bakery', 'caramel-slice': 'bakery',
  spanakopita: 'bakery', weetbix: 'hot-meals', 'coco-pops': 'sweet', naan: 'hot-meals', pavlova: 'sweet', 'sticky-date-pudding': 'sweet', 'carrot-cake': 'bakery', 'sponge-cake': 'bakery', loukoumades: 'bakery',
  'cheese-bacon-roll': 'bakery', damper: 'bakery', 'honeycomb-bar': 'sweet', 'fruit-custard': 'sweet', 'sultana-bran': 'hot-meals', rissoles: 'hot-meals', 'fish-fingers': 'hot-meals', cupcake: 'bakery', 'fruit-cake': 'bakery',
  'potato-wedges': 'salty-crunchy', 'cheese-and-crackers': 'salty-crunchy', 'avocado-toast': 'hot-meals', 'granola-yoghurt': 'hot-meals', 'wafer-bar': 'sweet', 'cherry-ripe': 'sweet', 'choc-peanuts': 'sweet', 'choc-sultanas': 'sweet', 'cola-float': 'drinks',
  'bubble-tea': 'drinks', 'soft-drink': 'drinks', milkshake: 'drinks', 'fruit-smoothie': 'drinks',
  pastry: 'bakery', 'sausage-roll': 'bakery', 'pancakes-and-donuts': 'bakery', 'garlic-bread': 'bakery', 'meat-pie': 'bakery', 'cafe-muffin': 'bakery', 'banana-bread-cafe': 'bakery', 'chocolate-cake': 'bakery', scones: 'bakery', 'vanilla-slice': 'bakery',
};

export function cravingTypeOf(cravingId: string): CravingTypeId | undefined {
  return Object.prototype.hasOwnProperty.call(CRAVING_TYPE_OF, cravingId) ? CRAVING_TYPE_OF[cravingId] : undefined;
}

export function cravingIdsOfType(type: CravingTypeId): string[] {
  return Object.keys(CRAVING_TYPE_OF).filter((id) => CRAVING_TYPE_OF[id] === type);
}
