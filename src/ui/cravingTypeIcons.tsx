import type { CravingTypeId } from '@culinerity/core';
import type { IconKind } from './recipeIcons';

const BOWL = 'M3 12h18a9 9 0 01-18 0zM8 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4';

const PATHS: Record<CravingTypeId | 'all', string> = {
  all: 'M5 5.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM14 5.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM5 15.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM14 15.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0z',
  'fast-food': 'M4 10c0-3 3.5-5 8-5s8 2 8 5zM4 13.5h16M5 17h14a1 1 0 010 2H5a1 1 0 010-2z',
  sweet: 'M9 12a3 3 0 106 0 3 3 0 00-6 0zM9.5 10L4 7v10l5.5-3M14.5 10L20 7v10l-5.5-3',
  'salty-crunchy': 'M6 10h12l-1.5 10h-9zM8 10V4M11 10V3M14 10V4.5M16.5 10V5.5',
  'hot-meals': BOWL,
  drinks: 'M6 8h12l-1.5 12h-9zM6 12h12M13 8l2-5h3',
  bakery: 'M4 11a4 4 0 014-4h8a4 4 0 014 4v1H4zM5 12v7h14v-7',
};

/** A small round-pill glyph: our own strokes, currentColor, decorative. */
export function CravingTypeIcon({ type }: { type: CravingTypeId | 'all' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">
      <path d={PATHS[type]} />
    </svg>
  );
}

/** Round icon for a craving that has no photo (a drawing from the recipe icon set). */
export const CRAVING_ICON: Record<string, IconKind> = {
  'chicken-nuggets': 'plate', 'fish-and-chips': 'plate', 'sausage-roll': 'plate', 'chinese-takeaway': 'rice', nachos: 'tray',
  'tacos-burritos': 'sandwich', 'anzac-biscuits': 'plate', milkshake: 'bowl', 'butter-chicken-jar-sauce': 'curry', 'lasagne-frozen': 'pasta',
  'pad-thai': 'noodles', 'takeaway-curry': 'curry', 'creamy-pasta': 'pasta', 'bacon-and-egg-roll': 'sandwich', 'ice-cream': 'bowl', 'tim-tams': 'plate',
  'savoury-snacks': 'tray', 'pancakes-and-donuts': 'plate', 'garlic-bread': 'sandwich',
  sushi: 'rice', 'acai-bowl': 'bowl', 'meat-pie': 'plate', 'chiko-roll': 'plate', 'cheese-toastie': 'sandwich',
  'cafe-muffin': 'plate', 'fruit-smoothie': 'bowl', 'muesli-bar': 'plate', 'mac-and-cheese': 'pasta', 'banana-bread-cafe': 'plate', 'chocolate-cake': 'plate', 'spaghetti-bolognese': 'pasta',
  'banh-mi': 'sandwich', laksa: 'noodles', gozleme: 'plate', scones: 'plate', 'vanilla-slice': 'plate', dumplings: 'plate', 'spring-rolls': 'plate',
  pide: 'plate', 'roast-chicken-and-chips': 'plate', souvlaki: 'sandwich',
  lamington: 'plate', 'cinnamon-scroll': 'plate', 'hash-browns': 'plate', 'loaded-fries': 'tray', 'fish-burger': 'sandwich', 'curry-puffs': 'plate',
  bao: 'plate', 'nasi-goreng': 'rice', 'custard-tart': 'plate', 'hot-chocolate': 'bowl', pho: 'noodles',
  'hot-dog': 'sandwich', 'hot-cross-buns': 'plate', 'jam-cream-biscuits': 'plate', 'flavoured-milk': 'bowl', cheesecake: 'plate', calamari: 'tray',
  'katsu-curry': 'rice', 'chicken-wrap': 'sandwich', 'schnitzel-roll': 'sandwich', 'apple-pie': 'plate',
  'iced-coffee': 'bowl', 'energy-drink': 'bowl', croissant: 'plate', danish: 'plate', ramen: 'noodles', popcorn: 'tray', bagel: 'sandwich',
  'vegemite-toast': 'sandwich', 'spaghetti-on-toast': 'noodles', crumpets: 'plate', 'potato-crisps': 'tray', lollies: 'tray', baklava: 'plate', 'ice-cream-cone': 'plate', brownie: 'plate', 'caramel-slice': 'plate',
  spanakopita: 'plate', weetbix: 'bowl', 'coco-pops': 'bowl', naan: 'sandwich', pavlova: 'plate', 'sticky-date-pudding': 'plate', 'carrot-cake': 'plate', 'sponge-cake': 'plate', loukoumades: 'plate',
  'cheese-bacon-roll': 'sandwich', damper: 'plate', 'honeycomb-bar': 'plate', 'fruit-custard': 'bowl', 'sultana-bran': 'bowl', rissoles: 'plate', 'fish-fingers': 'plate', cupcake: 'plate', 'fruit-cake': 'plate',
  'potato-wedges': 'tray', 'cheese-and-crackers': 'plate', 'avocado-toast': 'sandwich', 'granola-yoghurt': 'bowl', 'wafer-bar': 'plate', 'cherry-ripe': 'plate', 'choc-peanuts': 'tray', 'choc-sultanas': 'tray', 'cola-float': 'bowl',
};
