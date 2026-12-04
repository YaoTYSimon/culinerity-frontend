import { CPI_FOOD } from './generated/cpi.generated';

export interface CpiPoint {
  month: string;
  pct: number;
}

export interface CpiTrend {
  title: string;
  publisher: string;
  seriesId: string;
  url: string;
  licence: string;
  checked: string;
  unit: string;
  melbourne: CpiPoint[];
  australia: CpiPoint[];
}

/** The bundled ABS food CPI (annual change). Official, national context only; it says nothing about one item or store. */
export function cpiFoodTrend(): CpiTrend {
  return {
    title: CPI_FOOD.title, publisher: CPI_FOOD.publisher, seriesId: CPI_FOOD.seriesId, url: CPI_FOOD.url,
    licence: CPI_FOOD.licence, checked: CPI_FOOD.checked, unit: CPI_FOOD.unit,
    melbourne: CPI_FOOD.melbourne.map((p) => ({ ...p })), australia: CPI_FOOD.australia.map((p) => ({ ...p })),
  };
}
