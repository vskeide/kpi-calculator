import JSONstat from 'jsonstat-toolkit';
import type { CpiCode, GranularityLevel, SsbData } from '../types';

const BASE = 'https://data.ssb.no/api/pxwebapi/v2';
const TABLE = '14700';
const LANG = 'no';
const DIM = 'VareTjenesteGrp';
const CODELIST = 'vs_CoiCop2018Kpi01';
const CONTENTS_INDEX = 'KpiIndMnd';

// National CPI weights (2024 basket, per mille → share).
// Bundled fallback used when the API doesn't expose weights.
// Division level (COICOP 1-digit blocks) only.
const NATIONAL_WEIGHTS_DIVISION: Record<string, number> = {
  '01': 0.133,
  '02': 0.035,
  '03': 0.041,
  '04': 0.277,
  '05': 0.052,
  '06': 0.030,
  '07': 0.143,
  '08': 0.027,
  '09': 0.112,
  '10': 0.011,
  '11': 0.066,
  '12': 0.073,
};

function codeLevel(code: string): GranularityLevel {
  if (code === '00') return 0;
  if (/^\d{2}$/.test(code)) return 1;
  const dots = (code.match(/\./g) || []).length;
  if (dots === 1) return 2;
  return 3;
}

function parentOf(code: string): string | null {
  if (code === '00') return null;
  if (/^\d{2}$/.test(code)) return '00';
  const parts = code.split('.');
  if (parts.length === 2) return parts[0];
  return parts.slice(0, -1).join('.');
}

interface MetadataVar {
  id?: string;
  values?: string[];
  valueTexts?: string[];
}

interface MetadataResponse {
  variables?: MetadataVar[];
  firstPeriod?: string;
  lastPeriod?: string;
}

export async function fetchSsbData(): Promise<SsbData> {
  // 1. Fetch metadata to get code labels and date range
  const metaUrl = `${BASE}/tables/${TABLE}/metadata?lang=${LANG}`;
  const metaRes = await fetch(metaUrl);
  if (!metaRes.ok) throw new Error(`Metadata fetch failed: ${metaRes.status}`);
  const meta: MetadataResponse = await metaRes.json();

  const vars: MetadataVar[] = meta.variables ?? [];
  const dimVar = vars.find((v) => v.id === DIM);
  const tidVar = vars.find((v) => v.id === 'Tid');

  const rawCodes: string[] = dimVar?.values ?? [];
  const rawLabels: string[] = dimVar?.valueTexts ?? [];

  const firstPeriod = meta.firstPeriod ?? tidVar?.values?.[0] ?? '2015M01';
  const lastPeriod = meta.lastPeriod ?? tidVar?.values?.[tidVar.values!.length - 1] ?? '2025M01';

  const firstYear = parseInt(firstPeriod.slice(0, 4));
  const lastYear = parseInt(lastPeriod.slice(0, 4));

  const codes: CpiCode[] = rawCodes.map((code, i) => ({
    code,
    label: rawLabels[i] ?? code,
    level: codeLevel(code),
    parentCode: parentOf(code),
  }));

  // 2. Fetch all index data in one call
  const fromPeriod = `${firstYear}M01`;
  const dataUrl =
    `${BASE}/tables/${TABLE}/data?lang=${LANG}` +
    `&valueCodes[${DIM}]=*` +
    `&valueCodes[ContentsCode]=${CONTENTS_INDEX}` +
    `&valueCodes[Tid]=from(${fromPeriod})` +
    `&codelist[${DIM}]=${CODELIST}` +
    `&outputformat=json-stat2`;

  const dataRes = await fetch(dataUrl);
  if (!dataRes.ok) throw new Error(`Data fetch failed: ${dataRes.status}`);
  const rawJson = await dataRes.json();

  const ds = JSONstat(rawJson).Dataset(0);
  const groupDim = ds.Dimension(DIM);
  const timeDim = ds.Dimension('Tid');
  const groupIds = groupDim.id;
  const timeIds = timeDim.id;
  const flatValues = ds.value;
  const nTime = timeIds.length;

  // Compute annual averages per code
  const annualIndex: Record<string, Record<number, number>> = {};
  const annualCount: Record<string, Record<number, number>> = {};

  groupIds.forEach((code, gi) => {
    annualIndex[code] = {};
    annualCount[code] = {};
    timeIds.forEach((period, ti) => {
      const val = flatValues[gi * nTime + ti];
      if (val === null || val === 0) return;
      const year = parseInt(period.slice(0, 4));
      annualIndex[code][year] = (annualIndex[code][year] ?? 0) + val;
      annualCount[code][year] = (annualCount[code][year] ?? 0) + 1;
    });
    // Convert sums to averages
    for (const y of Object.keys(annualIndex[code])) {
      const yr = Number(y);
      annualIndex[code][yr] = annualIndex[code][yr] / annualCount[code][yr];
    }
  });

  // 3. National weights at division level only (fallback bundle)
  const nationalWeights: Record<string, number> = { ...NATIONAL_WEIGHTS_DIVISION };

  // Propagate division weights up to total (for reference)
  nationalWeights['00'] = 1.0;

  return { codes, annualIndex, firstYear, lastYear, nationalWeights };
}
