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
  // 1. Fetch metadata for date range only — codes come from the data response
  //    because the metadata endpoint only returns base-level codes, not the
  //    full COICOP hierarchy (which requires the codelist parameter).
  let firstYear = 2015;
  let lastYear = new Date().getFullYear();

  try {
    const metaUrl = `${BASE}/tables/${TABLE}/metadata?lang=${LANG}`;
    const metaRes = await fetch(metaUrl);
    if (metaRes.ok) {
      const meta: MetadataResponse = await metaRes.json();
      const vars: MetadataVar[] = meta.variables ?? [];
      const tidVar = vars.find((v) => v.id === 'Tid');
      const firstPeriod = meta.firstPeriod ?? tidVar?.values?.[0];
      const lastPeriod = meta.lastPeriod ?? tidVar?.values?.[tidVar?.values?.length - 1];
      if (firstPeriod) firstYear = parseInt(firstPeriod.slice(0, 4));
      if (lastPeriod) lastYear = parseInt(lastPeriod.slice(0, 4));
    }
  } catch {
    // Non-fatal: fall back to default year range
  }

  // 2. Fetch all index data in one call using the codelist to expand all
  //    COICOP levels (Total / Divisions / Groups / Classes).
  const fromPeriod = `${firstYear}M01`;
  const dataUrl =
    `${BASE}/tables/${TABLE}/data?lang=${LANG}` +
    `&valueCodes[${DIM}]=*` +
    `&valueCodes[ContentsCode]=${CONTENTS_INDEX}` +
    `&valueCodes[Tid]=from(${fromPeriod})` +
    `&codelist[${DIM}]=${CODELIST}` +
    `&outputformat=json-stat2`;

  const dataRes = await fetch(dataUrl);
  if (!dataRes.ok) throw new Error(`Datafetch feilet: ${dataRes.status} ${dataRes.statusText}`);
  const rawJson = await dataRes.json();

  const ds = JSONstat(rawJson).Dataset(0);
  const groupDim = ds.Dimension(DIM);
  const timeDim = ds.Dimension('Tid');
  const groupIds = groupDim.id;
  const timeIds = timeDim.id;
  const flatValues = ds.value;
  const nTime = timeIds.length;

  if (groupIds.length === 0) {
    throw new Error('SSB-responsen inneholdt ingen varekoder. Sjekk API-tilgang.');
  }

  // 3. Build codes from the data response — this has ALL levels because the
  //    codelist expansion is applied, unlike the metadata endpoint.
  const codes: CpiCode[] = groupIds.map((code) => {
    const cat = groupDim.Category(code);
    return {
      code,
      label: cat?.label ?? code,
      level: codeLevel(code),
      parentCode: parentOf(code),
    };
  });

  // Derive lastYear from the time dimension if metadata gave no useful value
  if (timeIds.length > 0) {
    const lastPeriodFromData = timeIds[timeIds.length - 1];
    const yearFromData = parseInt(lastPeriodFromData.slice(0, 4));
    if (yearFromData > lastYear) lastYear = yearFromData;
  }

  // 4. Compute annual averages per code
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
    for (const y of Object.keys(annualIndex[code])) {
      const yr = Number(y);
      annualIndex[code][yr] = annualIndex[code][yr] / annualCount[code][yr];
    }
  });

  // 5. National weights at division level only (bundled fallback)
  const nationalWeights: Record<string, number> = {
    ...NATIONAL_WEIGHTS_DIVISION,
    '00': 1.0,
  };

  return { codes, annualIndex, firstYear, lastYear, nationalWeights };
}
