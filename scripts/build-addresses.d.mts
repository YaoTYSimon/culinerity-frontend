export const OUT_PATH: string;
export const SOURCE: { publisher: string; title: string; url: string; licence: string; accessed: string };
export const WIRE_CAP: number;
export function buildGazetteer(rows: any[]): any;
export function validateGazetteer(g: any): string[];
export function fetchSample(scratch: string): Promise<{ rows: any[]; wire: number }>;
