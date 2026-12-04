export function exportReviewSheets(
  catalogue: { en: Record<string, string>; languages: { code: string; tag: string; messages: Record<string, string> }[] },
  out: string,
  only?: string,
): Promise<{ code: string; file: string; rows: number; priority: number }[]>;
