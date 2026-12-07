import type { FoodCatalogue, NutritionSource, PriceSource } from '../sources/interfaces';
import { MockCatalogue } from '../sources/mock/mockCatalogue';
import { MockNutritionSource } from '../sources/mock/mockNutritionSource';
import { MockPriceSource } from '../sources/mock/mockPriceSource';
import { LazyPlaceSource } from './lazyPlaceSource';
import type { PlaceSource } from '../places/source';
import type { ProfileStore } from '../storage/profileStore';

export interface Services {
  catalogue: FoodCatalogue;
  prices: PriceSource;
  nutrition: NutritionSource;
  places: PlaceSource;
  profiles: ProfileStore;
}

/** Platform-free wiring: the app injects its own ProfileStore. */
export function createCoreServices(profiles: ProfileStore): Services {
  return {
    catalogue: new MockCatalogue(),
    prices: new MockPriceSource(),
    nutrition: new MockNutritionSource(),
    places: new LazyPlaceSource(),
    profiles,
  };
}
