import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { ContributionItem } from '../types';
import { fmtPct } from '../utils/formatters';

interface Props {
  contributions: ContributionItem[];
}

const SSB_COLORS = ['#1a9d49', '#0075b2', '#274247', '#f2d018', '#c0392b', '#8e44ad', '#e67e22', '#16a085'];

export function ContributionsChart({ contributions }: Props) {
  if (contributions.length === 0) return null;

  const data = contributions.slice(0, 20).map((c, i) => ({
    ...c,
    color: c.ci >= 0 ? SSB_COLORS[i % 4] : '#c0392b',
  }));

  const maxAbs = Math.max(...data.map((d) => Math.abs(d.ci)));
  const domain: [number, number] = [-maxAbs * 1.1, maxAbs * 1.1];

  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 4 }}>
        Bidrag til personlig inflasjon per kategori
      </h2>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>
        Hvert søyle viser hvor mye en kategori bidrar til din totale prisindeks (prosentpoeng).
        Summerer til total personlig inflasjon.
      </p>
      <ResponsiveContainer width="100%" height={Math.max(220, data.length * 28)}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 60, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
          <XAxis
            type="number"
            domain={domain}
            tickFormatter={(v) => fmtPct(v)}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={160}
            tick={{ fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [fmtPct(Number(value)), 'Bidrag']}
          />
          <ReferenceLine x={0} stroke="#555" />
          <Bar dataKey="ci" name="Bidrag">
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
