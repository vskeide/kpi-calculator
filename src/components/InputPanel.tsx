import { useMemo } from 'react';
import type { AppState, CpiCode, GranularityLevel, SsbData } from '../types';
import { codesAtLevel, computeShares } from '../utils/calculations';
import { fmtNum, fmtPct } from '../utils/formatters';

interface PriceGrowth {
  total: number;
  annual: number;
}

function computePriceGrowth(
  codes: CpiCode[],
  annualIndex: Record<string, Record<number, number>>,
  y0: number,
  y1: number,
): Record<string, PriceGrowth> {
  if (y1 <= y0) return {};
  const n = y1 - y0;
  const out: Record<string, PriceGrowth> = {};
  for (const c of codes) {
    const I0 = annualIndex[c.code]?.[y0];
    const I1 = annualIndex[c.code]?.[y1];
    if (!I0 || !I1) continue;
    const ratio = I1 / I0;
    out[c.code] = {
      total: (ratio - 1) * 100,
      annual: (Math.pow(ratio, 1 / n) - 1) * 100,
    };
  }
  return out;
}

function growthColor(growth: number, officialGrowth: number | null): string {
  if (officialGrowth === null) return '#888';
  const diff = growth - officialGrowth;
  if (diff > 0.5) return '#c0392b';
  if (diff < -0.5) return '#1a9d49';
  return '#888';
}

function fmtGrowthLabel(total: number, annual: number): string {
  const s = (v: number) => (v >= 0 ? '+' : '') + fmtNum(v, 1) + '%';
  return `${s(total)} tot. (${s(annual)} p.a.)`;
}

interface Props {
  state: AppState;
  data: SsbData | null;
  onChange: (updater: (prev: AppState) => AppState) => void;
  onCopyLink: () => void;
}

const LEVEL_LABELS: Record<GranularityLevel, string> = {
  0: 'Totalindeks',
  1: 'Divisjoner (2-siffer)',
  2: 'Grupper (3-siffer)',
  3: 'Full detaljering',
};

// Shared grid column definition — header and every data row use this same string
// so all columns stay perfectly aligned without a real <table>.
const TABLE_COLS = '38px 1fr 174px 56px 80px 30px 54px';

function btn(active: boolean) {
  return {
    padding: '6px 14px',
    border: `1px solid ${active ? '#0075b2' : '#ccc'}`,
    background: active ? '#0075b2' : '#fff',
    color: active ? '#fff' : '#333',
    cursor: 'pointer',
    borderRadius: 4,
    fontSize: 13,
  } as React.CSSProperties;
}

export function InputPanel({ state, data, onChange, onCopyLink }: Props) {
  const { startYear, endYear, wageStart, wageEnd, level, inputMode, weights } = state;

  const years = useMemo(() => {
    if (!data) return [];
    const arr: number[] = [];
    for (let y = data.firstYear; y <= data.lastYear; y++) arr.push(y);
    return arr;
  }, [data]);

  const selectedCodes: CpiCode[] = useMemo(
    () => (data ? codesAtLevel(data.codes, level) : []),
    [data, level],
  );

  const shares = useMemo(
    () => computeShares(selectedCodes, weights, inputMode),
    [selectedCodes, weights, inputMode],
  );

  const weightTotal = useMemo(
    () => selectedCodes.reduce((s, c) => s + (weights[c.code] ?? 0), 0),
    [selectedCodes, weights],
  );

  const sumOk = inputMode === 'pct' ? Math.abs(weightTotal - 100) < 0.5 : weightTotal > 0;

  const officialGrowthPct = useMemo((): number | null => {
    if (!data || endYear <= startYear) return null;
    const I0 = data.annualIndex['00']?.[startYear];
    const I1 = data.annualIndex['00']?.[endYear];
    if (!I0 || !I1) return null;
    return (I1 / I0 - 1) * 100;
  }, [data, startYear, endYear]);

  const priceGrowthByCode = useMemo(
    () => (data ? computePriceGrowth(selectedCodes, data.annualIndex, startYear, endYear) : {}),
    [data, selectedCodes, startYear, endYear],
  );

  function setWeight(code: string, val: string) {
    const num = parseFloat(val.replace(',', '.'));
    onChange((prev) => ({
      ...prev,
      weights: { ...prev.weights, [code]: isNaN(num) ? 0 : num },
    }));
  }

  function normalise() {
    if (weightTotal <= 0) return;
    const factor = inputMode === 'pct' ? 100 / weightTotal : 1;
    onChange((prev) => {
      const newW: Record<string, number> = {};
      for (const c of selectedCodes) {
        newW[c.code] = ((prev.weights[c.code] ?? 0) * factor);
      }
      return { ...prev, weights: newW };
    });
  }

  function useNational() {
    if (!data) return;
    onChange((prev) => {
      const newW: Record<string, number> = {};
      for (const c of selectedCodes) {
        const natShare = data.nationalWeights[c.code] ?? 0;
        newW[c.code] = inputMode === 'pct' ? natShare * 100 : natShare * 100000;
      }
      return { ...prev, weights: newW };
    });
  }

  function setLevel(newLevel: GranularityLevel) {
    onChange((prev) => ({ ...prev, level: newLevel, weights: {} }));
  }

  const inputLabel = inputMode === 'nok' ? 'NOK/mnd' : '%';

  return (
    <div
      style={{
        background: '#f8f9fa',
        border: '1px solid #e0e0e0',
        borderRadius: 8,
        padding: 20,
        marginBottom: 24,
      }}
    >
      {/* Period + Wages */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginBottom: 20 }}>
        <fieldset style={{ border: '1px solid #ddd', borderRadius: 6, padding: '10px 16px', minWidth: 200 }}>
          <legend style={{ fontWeight: 600, color: '#274247', padding: '0 4px' }}>Periode</legend>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <label style={{ fontSize: 13 }}>
              Fra{' '}
              <select
                value={startYear}
                onChange={(e) =>
                  onChange((p) => ({ ...p, startYear: Number(e.target.value) }))
                }
                style={{ marginLeft: 4 }}
              >
                {years.map((y) => (
                  <option key={y} value={y} disabled={y >= endYear}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              Til{' '}
              <select
                value={endYear}
                onChange={(e) =>
                  onChange((p) => ({ ...p, endYear: Number(e.target.value) }))
                }
                style={{ marginLeft: 4 }}
              >
                {years.map((y) => (
                  <option key={y} value={y} disabled={y <= startYear}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset style={{ border: '1px solid #ddd', borderRadius: 6, padding: '10px 16px', minWidth: 280 }}>
          <legend style={{ fontWeight: 600, color: '#274247', padding: '0 4px' }}>Årslønn (NOK)</legend>
          <div style={{ display: 'flex', gap: 16 }}>
            <label style={{ fontSize: 13 }}>
              Startår{' '}
              <input
                type="number"
                value={wageStart}
                min={0}
                step={10000}
                onChange={(e) =>
                  onChange((p) => ({ ...p, wageStart: Number(e.target.value) }))
                }
                style={{ width: 110, marginLeft: 4 }}
              />
            </label>
            <label style={{ fontSize: 13 }}>
              Sluttår{' '}
              <input
                type="number"
                value={wageEnd}
                min={0}
                step={10000}
                onChange={(e) =>
                  onChange((p) => ({ ...p, wageEnd: Number(e.target.value) }))
                }
                style={{ width: 110, marginLeft: 4 }}
              />
            </label>
          </div>
        </fieldset>
      </div>

      {/* Granularity toggle */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, color: '#274247', fontSize: 14, marginBottom: 8 }}>
          Granularitetsnivå
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {([0, 1, 2, 3] as GranularityLevel[]).map((lvl) => (
            <button key={lvl} style={btn(level === lvl)} onClick={() => setLevel(lvl)}>
              {LEVEL_LABELS[lvl]}
            </button>
          ))}
        </div>
      </div>

      {/* Weight input mode */}
      <div style={{ marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: '#274247', fontSize: 14, marginRight: 12 }}>
          Kurvvekter som:
        </span>
        <button
          style={btn(inputMode === 'pct')}
          onClick={() => onChange((p) => ({ ...p, inputMode: 'pct' }))}
        >
          Prosent (%)
        </button>{' '}
        <button
          style={btn(inputMode === 'nok')}
          onClick={() => onChange((p) => ({ ...p, inputMode: 'nok' }))}
        >
          NOK/mnd
        </button>
      </div>

      {/* Weight inputs table */}
      {selectedCodes.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 10,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontWeight: 600, color: '#274247', fontSize: 14 }}>
              Din forbrukskurv
            </span>
            {!sumOk && (
              <span style={{ color: '#c0392b', fontSize: 13 }}>
                ⚠ Sum = {fmtNum(weightTotal)}{inputMode === 'pct' ? '%' : ' NOK'} — bør være{' '}
                {inputMode === 'pct' ? '100%' : '> 0'}
              </span>
            )}
            {!sumOk && (
              <button
                style={{ ...btn(false), fontSize: 12 }}
                onClick={normalise}
              >
                Normaliser
              </button>
            )}
            {data && (
              <button style={{ ...btn(false), fontSize: 12 }} onClick={useNational}>
                Bruk nasjonal kurv
              </button>
            )}
          </div>

          {/* Column-aligned table using CSS grid */}
          <div style={{ overflowX: 'auto' }}>

            {/* Header row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: TABLE_COLS,
                alignItems: 'end',
                borderBottom: '2px solid #d0d0d0',
                paddingBottom: 4,
                marginBottom: 1,
                userSelect: 'none',
              }}
            >
              {/* Code col — no header text */}
              <div />

              {/* Kategori */}
              <div style={{ fontSize: 12, fontWeight: 600, color: '#555', paddingLeft: 2 }}>
                Kategori
              </div>

              {/* Prisendring — tinted to match cell background */}
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#4a6741',
                  background: '#eaf2e6',
                  borderRadius: '4px 4px 0 0',
                  padding: '4px 8px 2px',
                  textAlign: 'right',
                  lineHeight: 1.3,
                }}
              >
                Prisendring{' '}
                <span
                  style={{ cursor: 'help', color: '#7aaa70', fontWeight: 400, fontSize: 11 }}
                  title={`Kor mykje denne kategorien har auka i pris over perioden ${startYear}–${endYear}. Totalt og annualisert (p.a.). Raud = over samla KPI, grøn = under.`}
                >
                  ⓘ
                </span>
                <div style={{ fontSize: 10, fontWeight: 400, color: '#7aaa70' }}>
                  tot. &amp; p.a.
                </div>
              </div>

              {/* National reference */}
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#bbb',
                  textAlign: 'right',
                  paddingRight: 4,
                  lineHeight: 1.3,
                }}
                title="Nasjonale referansevekter (SSB 2024-basket)"
              >
                Ref.
                <div style={{ fontSize: 9, fontWeight: 400 }}>nasjonal</div>
              </div>

              {/* Din andel input header */}
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#274247',
                  textAlign: 'right',
                  paddingRight: 4,
                  lineHeight: 1.3,
                }}
              >
                Din andel{' '}
                <span
                  style={{ cursor: 'help', color: '#888', fontWeight: 400, fontSize: 11 }}
                  title="Kor stor del av forbruket ditt som går til denne kategorien. Skriv inn i valt eining (% eller NOK/mnd)."
                >
                  ⓘ
                </span>
              </div>

              {/* Unit col */}
              <div />

              {/* Computed share */}
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#aaa',
                  textAlign: 'right',
                  paddingRight: 4,
                }}
              >
                {sumOk ? 'Andel' : ''}
              </div>
            </div>

            {/* Data rows */}
            {selectedCodes.map((c, idx) => {
              const natShare = data?.nationalWeights[c.code];
              const pg = priceGrowthByCode[c.code];
              const pgColor = pg ? growthColor(pg.total, officialGrowthPct) : '#bbb';
              const rowBg = idx % 2 === 0 ? '#fff' : '#f9f9f9';
              return (
                <div
                  key={c.code}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: TABLE_COLS,
                    alignItems: 'center',
                    background: rowBg,
                    borderBottom: '1px solid #efefef',
                    minHeight: 32,
                  }}
                >
                  {/* Code */}
                  <span
                    style={{
                      fontSize: 10,
                      color: '#bbb',
                      fontFamily: 'monospace',
                      paddingLeft: 2,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.code}
                  </span>

                  {/* Label — flex:1 equivalent, gets all leftover space */}
                  <span
                    style={{
                      fontSize: 13,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      paddingLeft: 2,
                      paddingRight: 10,
                    }}
                    title={c.label}
                  >
                    {c.label}
                  </span>

                  {/* Prisendring — read-only display column, tinted */}
                  <div
                    style={{
                      background: '#eaf2e6',
                      padding: '3px 8px',
                      alignSelf: 'stretch',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                    title={
                      pg
                        ? `Totalt: ${fmtNum(pg.total, 1)}%, Annualisert: ${fmtNum(pg.annual, 1)}% p.a.`
                        : ''
                    }
                  >
                    <span
                      style={{
                        fontSize: 11,
                        color: pgColor,
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pg ? fmtGrowthLabel(pg.total, pg.annual) : '–'}
                    </span>
                  </div>

                  {/* National reference weight */}
                  <span
                    style={{
                      fontSize: 11,
                      color: '#ccc',
                      textAlign: 'right',
                      paddingRight: 4,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {natShare !== undefined ? `${fmtNum(natShare * 100, 1)}%` : ''}
                  </span>

                  {/* Weight input */}
                  <input
                    type="number"
                    min={0}
                    step={inputMode === 'pct' ? 1 : 500}
                    value={weights[c.code] ?? ''}
                    placeholder="0"
                    onChange={(e) => setWeight(c.code, e.target.value)}
                    style={{
                      width: '100%',
                      textAlign: 'right',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      padding: '3px 4px',
                    }}
                  />

                  {/* Unit label */}
                  <span style={{ fontSize: 11, color: '#888', paddingLeft: 4, whiteSpace: 'nowrap' }}>
                    {inputLabel}
                  </span>

                  {/* Computed share % */}
                  <span
                    style={{
                      fontSize: 11,
                      color: '#888',
                      textAlign: 'right',
                      paddingRight: 4,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {sumOk ? fmtPct(shares[c.code] ?? 0, false) : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Copy link */}
      <div style={{ marginTop: 12 }}>
        <button
          style={{
            padding: '8px 16px',
            background: '#274247',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 13,
          }}
          onClick={onCopyLink}
        >
          Kopier delingslenke
        </button>
      </div>
    </div>
  );
}
