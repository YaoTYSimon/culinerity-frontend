import type { PlaceCore } from './export-place-text.mjs';
export function importPlaceText(
  core: PlaceCore,
  from: string,
  options?: { lang?: string; tables?: string },
): Promise<{ code: string; translated: number; missing: number; rejected: { file: string; index?: string; why: string; english?: string }[] }[]>;
