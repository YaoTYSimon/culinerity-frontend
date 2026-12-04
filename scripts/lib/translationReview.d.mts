export const COLUMNS: string[];
export const STATUSES: string[];
export function isPriority(key: string, english?: string): boolean;
export function placeholders(text: string): string[];
export function toCsv(rows: string[][]): string;
export function parseCsv(text: string): string[][];
export function reviewRows(english: Record<string, string>, messages: Record<string, string>): string[][];
export function pluralFormCount(tag: string): number;
export function checkReview(input: { csvText: string; english: Record<string, string>; messages: Record<string, string>; tag: string }): {
  errors: string[]; warnings: string[]; changes: { key: string; priority: boolean; before: string; after: string; comment: string; status: string }[]; summary: { rows: number; keys: number; changed: number; priorityChanged: number; unchanged: number } | null;
};
export function formatReport(input: { lang: string; result: ReturnType<typeof checkReview> }): string;
