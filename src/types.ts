export type GranularityLevel = 0 | 1 | 2 | 3;
export type InputMode = 'nok' | 'pct';

export interface AppState {
  startYear: number;
  endYear: number;
  wageStart: number;
  wageEnd: number;
  level: GranularityLevel;
  inputMode: InputMode;
  weights: Record<string, number>;
}

export interface CpiCode {
  code: string;
  label: string;
  level: GranularityLevel;
  parentCode: string | null;
}

export interface SsbData {
  codes: CpiCode[];
  annualIndex: Record<string, Record<number, number>>;
  firstYear: number;
  lastYear: number;
  nationalWeights: Record<string, number>;
}

export interface YearPoint {
  year: number;
  P: number;
  O: number;
  W: number;
  R: number;
  Ro: number;
}

export interface ContributionItem {
  code: string;
  label: string;
  ci: number;
  share: number;
}

export interface BasketItem {
  code: string;
  label: string;
  userShare: number;
  nationalShare: number;
  priceGrowth: number;
  weightGap: number;
}

export interface CalcResult {
  yearPoints: YearPoint[];
  contributions: ContributionItem[];
  basketItems: BasketItem[];
  shares: Record<string, number>;
  personalInflation: number;
  officialInflation: number;
  wageGrowth: number;
  realWageChange: number;
  realWageChangeOfficial: number;
}
