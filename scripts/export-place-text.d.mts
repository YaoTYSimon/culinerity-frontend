export interface PlaceCore {
  strings: string[];
  /** Strings that get chunks of their own. */
  apart?: Set<string>;
  /** Where the tables live, when not the places'. */
  tables?: string;
  codes: string[];
  placeTextKey(english: string): string;
  lostFacts(english: string, translated: string): string[];
}
export function exportPlaceText(core: PlaceCore, out: string, options?: { lang?: string; all?: boolean; tables?: string }): Promise<{ strings: number; chars: number; chunks: number }>;
