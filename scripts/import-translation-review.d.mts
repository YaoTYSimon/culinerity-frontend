export function reviewCsv(
  catalogue: { en: Record<string, string>; languages: { code: string; tag: string; messages: Record<string, string> }[] },
  csvText: string,
  code: string,
): { lang: string; result: { errors: string[]; warnings: string[]; changes: { key: string; priority: boolean; before: string; after: string; comment: string; status: string }[]; summary: { rows: number; keys: number; changed: number; priorityChanged: number; unchanged: number } | null }; report: string };
