export const OUT_PATH: string;
export const DEDUPE_METERS: number;
export const CENSUS_YEAR: number;
export function fetchRows(fetchFn?: typeof fetch): Promise<any[]>;
export function normaliseRows(rows: any[]): { places: any[]; counts: Record<string, number> };
export function dedupeAgainst<T extends { id: string; name: string; lat: number; lng: number }>(places: T[], others: { name: string; lat: number; lng: number; tier: string }[], meters?: number): { kept: T[]; dropped: { id: string; name: string; of: string; tier: string }[] };
export function readChecked(path?: string): { name: string; lat: number; lng: number; tier: string }[];
export function readOverture(dir?: string): { name: string; lat: number; lng: number; tier: string }[];
export function render(places: any[]): string;
