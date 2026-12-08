export interface PlaceCore {
  strings: string[];
  codes: string[];
  placeTextKey(english: string): string;
  lostFacts(english: string, translated: string): string[];
}
export function exportPlaceText(core: PlaceCore, out: string, options?: { lang?: string; all?: boolean; tables?: string }): Promise<{ strings: number; chars: number; chunks: number }>;
