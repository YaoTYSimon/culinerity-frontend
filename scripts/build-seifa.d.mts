export const LGA_CODES: Record<string, string>;
export function pickSeifa(csv: string, codes?: Record<string, string>): Record<string, { decile: number; score: number }>;
export function renderSeifa(seifa: Record<string, { decile: number; score: number }>): string;
