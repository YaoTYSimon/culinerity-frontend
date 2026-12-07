export const LIQUOR_DIR: string;
export const RELEASE_FILE_URL: string;
export function releaseOf(sheet: Record<string, string>[]): string;
export function tradingName(raw: string): string | null;
export function normaliseLicences(sheet: Record<string, string>[]): { places: { id: string; name: string; address: string; postcode: string; lat: number; lng: number }[]; counts: Record<string, number> };
export function renderFiles(places: { id: string; name: string; address: string; postcode: string; lat: number; lng: number }[], release: string): Record<string, string>;
export const PLAUSIBLE_METERS: number;
export function plausibleGeocode<T extends { postcode: string; lat: number; lng: number }>(places: T[], anchors: { postcode?: string; lat: number; lng: number }[], meters?: number): { kept: T[]; dropped: T[] };
