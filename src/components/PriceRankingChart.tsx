import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import type { GranularityLevel, SsbData } from '../types';
import { codesAtLevel } from '../utils/calculations';
import { fmtNum } from '../utils/formatters';

interface Props {
  data: SsbData;
  level: GranularityLevel;
  startYear: number;
  endYear: number;
}

interface RankItem {
  code: string;
  label: string;
  shortLabel: string;
  totalGrowthPct: number;
  annualGrowthPct: number;
}

const ABOVE_COLOR = '#e8391d';
const BELOW_COLOR = '#1a9d49';
const AT_COLOR = '#888';

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function PriceRankingChart({ data, level, startYear, endYear }: Props) {
  if (endYear <= startYear) return null;

  const n = endYear - startYear;
  const codes = codesAtLevel(data.codes, level);
  if (codes.length === 0) return null;

  const officialI0 = data.annualIndex['00']?.[startYear];
  const officialI1 = data.annualIndex['00']?.[endYear];
  const officialGrowthPct =
    officialI0 && officialI1 ? (officialI1 / officialI0 - 1) * 100 : null;

  const items: RankItem[] = [];
  for (const c of codes) {
    const I0 = data.annualIndex[c.code]?.[startYear];
    const I1 = data.annualIndex[c.code]?.[endYear];
    if (!I0 || !I1) continue;
    const ratio = I1 / I0;
    items.push({
      code: c.code,
      label: c.label,
      shortLabel: truncate(c.label, level >= 2 ? 32 : 42),
      totalGrowthPct: (ratio - 1) * 100,
      annualGrowthPct: (Math.pow(ratio, 1 / n) - 1) * 100,
    });
  }

  items.sort((a, b) => b.totalGrowthPct - a.totalGrowthPct);

  if (items.length === 0) return null;

  const BAR_H = level >= 2 ? 18 : 22;
  const chartHeight = items.length * BAR_H + 60;
  const labelWidth = level >= 2 ? 240 : 280;

  function barColor(growth: number): string {
    if (officialGrowthPct === null) return AT_COLOR;
    const diff = growth - officialGrowthPct;
    if (diff > 0.5) return ABOVE_COLOR;
    if (diff < -0.5) return BELOW_COLOR;
    return AT_COLOR;
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 4 }}>
        Prisutvikling per kategori
      </h2>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 4 }}>
        Total prisvekst {startYear}–{endYear} per kategori, sortert høyest til lavest.
        {officialGrowthPct !== null && (
          <>
            {' '}Stiplet linje viser offisiell KPI-vekst (
            {(officialGrowthPct >= 0 ? '+' : '') + fmtNum(officialGrowthPct, 1)}%
            ).{' '}
            <span style={{ color: ABOVE_COLOR, fontWeight: 600 }}>Rød</span> = over KPI,{' '}
            <span style={{ color: BELOW_COLOR, fontWeight: 600 }}>grønn</span> = under KPI.
          </>
        )}
      </p>
      {items.length > 40 && (
        <p style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
          Viser alle {items.length} kategorier — rull for å se hele listen.
        </p>
      )}
      <div style={{ overflowY: 'auto', maxHeight: 720 }}>
        <div style={{ height: chartHeight, minWidth: 500 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={items}
              layout="vertical"
              margin={{ top: 4, right: 70, left: 0, bottom: 4 }}
              barSize={BAR_H - 4}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v) => `${v >= 0 ? '+' : ''}${fmtNum(v, 0)}%`}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={labelWidth}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: unknown) => {
                  const v = Number(value);
                  return [`${v >= 0 ? '+' : ''}${fmtNum(v, 1)}%`, 'Total prisvekst'];
                }}
                labelFormatter={(_label, payload) => {
                  if (!payload?.length) return '';
                  const item = payload[0].payload as RankItem;
                  const annStr =
                    (item.annualGrowthPct >= 0 ? '+' : '') +
                    fmtNum(item.annualGrowthPct, 1) +
                    '% p.a.';
                  return `${item.label} (${annStr})`;
                }}
              />
              {officialGrowthPct !== null && (
                <ReferenceLine
                  x={officialGrowthPct}
                  stroke="#274247"
                  strokeDasharray="5 3"
                  strokeWidth={1.5}
                  label={{
                    value: `KPI ${(officialGrowthPct >= 0 ? '+' : '') + fmtNum(officialGrowthPct, 1)}%`,
                    position: 'top',
                    fontSize: 11,
                    fill: '#274247',
                  }}
                />
              )}
              <Bar dataKey="totalGrowthPct" name="Prisvekst" isAnimationActive={items.length < 60}>
                {items.map((entry, i) => (
                  <Cell key={`cell-${i}`} fill={barColor(entry.totalGrowthPct)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
