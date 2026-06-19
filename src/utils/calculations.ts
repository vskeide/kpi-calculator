import type {
  AppState,
  CalcResult,
  CpiCode,
  GranularityLevel,
  SsbData,
  YearPoint,
  ContributionItem,
  BasketItem,
} from '../types';

export function codesAtLevel(codes: CpiCode[], level: GranularityLevel): CpiCode[] {
  return codes.filter((c) => c.level === level);
}

/** Normalise raw user weight inputs (NOK or %) into shares summing to 1. */
export function computeShares(
  selectedCodes: CpiCode[],
  weights: Record<string, number>,
  inputMode: 'nok' | 'pct',
): Record<string, number> {
  const total = selectedCodes.reduce((s, c) => s + (weights[c.code] ?? 0), 0);
  if (total <= 0) {
    // Equal weights fallback
    const eq = 1 / selectedCodes.length;
    return Object.fromEntries(selectedCodes.map((c) => [c.code, eq]));
  }
  if (inputMode === 'pct') {
    // Inputs are already %; normalise so they sum to 1
    return Object.fromEntries(
      selectedCodes.map((c) => [c.code, (weights[c.code] ?? 0) / total]),
    );
  }
  // NOK mode: normalise by total spending
  return Object.fromEntries(
    selectedCodes.map((c) => [c.code, (weights[c.code] ?? 0) / total]),
  );
}

/** Linearly interpolate wage for a given year between start and end. */
function interpWage(year: number, startYear: number, endYear: number, wageStart: number, wageEnd: number): number {
  if (startYear === endYear) return wageStart;
  const t = (year - startYear) / (endYear - startYear);
  return wageStart + t * (wageEnd - wageStart);
}

export function calculate(state: AppState, data: SsbData): CalcResult | null {
  const { startYear, endYear, wageStart, wageEnd, level, inputMode, weights } = state;
  if (endYear <= startYear) return null;

  const selectedCodes = codesAtLevel(data.codes, level);
  if (selectedCodes.length === 0) return null;

  const shares = computeShares(selectedCodes, weights, inputMode);

  const { annualIndex } = data;
  const y0 = startYear;
  const y1 = endYear;

  // Build year series
  const yearPoints: YearPoint[] = [];
  for (let y = y0; y <= y1; y++) {
    // Personal index: P(y) = 100 * Σ sᵢ * [Iᵢ(y) / Iᵢ(y0)]
    let P = 0;
    let validWeightSum = 0;
    for (const c of selectedCodes) {
      const Iy0 = annualIndex[c.code]?.[y0];
      const Iy = annualIndex[c.code]?.[y];
      if (Iy0 && Iy) {
        P += shares[c.code] * (Iy / Iy0);
        validWeightSum += shares[c.code];
      }
    }
    if (validWeightSum > 0 && validWeightSum < 1) {
      P = P / validWeightSum; // rescale if some codes missing
    }
    P *= 100;

    // Official index: use total code '00'
    const totalI0 = annualIndex['00']?.[y0];
    const totalIy = annualIndex['00']?.[y];
    const O = totalI0 && totalIy ? 100 * (totalIy / totalI0) : 100;

    // Wage index
    const wage0 = wageStart;
    const wageY = interpWage(y, y0, y1, wageStart, wageEnd);
    const W = 100 * (wageY / wage0);

    // Real buying power
    const R = P > 0 ? 100 * (W / P) : 0;
    const Ro = O > 0 ? 100 * (W / O) : 0;

    yearPoints.push({ year: y, P, O, W, R, Ro });
  }

  const finalP = yearPoints[yearPoints.length - 1]?.P ?? 100;
  const finalO = yearPoints[yearPoints.length - 1]?.O ?? 100;
  const finalW = yearPoints[yearPoints.length - 1]?.W ?? 100;

  const personalInflation = (finalP - 100) / 100;
  const officialInflation = (finalO - 100) / 100;
  const wageGrowth = (finalW - 100) / 100;
  const realWageChange = (finalP > 0 ? finalW / finalP : 1) - 1;
  const realWageChangeOfficial = (finalO > 0 ? finalW / finalO : 1) - 1;

  // Contributions: cᵢ = sᵢ * [Iᵢ(y1)/Iᵢ(y0) − 1]
  const contributions: ContributionItem[] = selectedCodes
    .map((c) => {
      const Iy0 = annualIndex[c.code]?.[y0];
      const Iy1 = annualIndex[c.code]?.[y1];
      const growth = Iy0 && Iy1 ? Iy1 / Iy0 - 1 : 0;
      return {
        code: c.code,
        label: c.label,
        ci: shares[c.code] * growth,
        share: shares[c.code],
      };
    })
    .sort((a, b) => Math.abs(b.ci) - Math.abs(a.ci));

  // Basket comparison (only where national weights exist)
  const basketItems: BasketItem[] = selectedCodes
    .filter((c) => data.nationalWeights[c.code] !== undefined)
    .map((c) => {
      const si = shares[c.code];
      const wi = data.nationalWeights[c.code] ?? 0;
      const Iy0 = annualIndex[c.code]?.[y0];
      const Iy1 = annualIndex[c.code]?.[y1];
      const priceGrowth = Iy0 && Iy1 ? (Iy1 / Iy0 - 1) * 100 : 0;
      const weightGap = (si - wi) * priceGrowth;
      return {
        code: c.code,
        label: c.label,
        userShare: si * 100,
        nationalShare: wi * 100,
        priceGrowth,
        weightGap,
      };
    })
    .sort((a, b) => b.userShare - a.userShare);

  return {
    yearPoints,
    contributions,
    basketItems,
    shares,
    personalInflation,
    officialInflation,
    wageGrowth,
    realWageChange,
    realWageChangeOfficial,
  };
}

/** Aggregate user weights from a finer level up to a coarser level. */
export function aggregateWeightsUp(
  fineWeights: Record<string, number>,
  fineCodes: CpiCode[],
  coarseCodes: CpiCode[],
): Record<string, number> {
  const coarseWeights: Record<string, number> = {};
  for (const coarseCode of coarseCodes) {
    // Find fine codes whose parent chain includes this coarse code
    const children = fineCodes.filter((fc) => {
      let cur: string | null = fc.code;
      while (cur !== null) {
        if (cur === coarseCode.code) return true;
        // Find parent
        const codeParts: string[] = cur.split('.');
        if (codeParts.length > 1) {
          cur = codeParts.slice(0, -1).join('.');
        } else if (/^\d{2}$/.test(cur) && cur !== '00') {
          cur = '00';
        } else {
          cur = null;
        }
      }
      return false;
    });
    const sum = children.reduce((s, fc) => s + (fineWeights[fc.code] ?? 0), 0);
    coarseWeights[coarseCode.code] = sum;
  }
  return coarseWeights;
}
