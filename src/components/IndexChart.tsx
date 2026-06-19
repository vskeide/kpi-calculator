import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import type { YearPoint } from '../types';
import { fmtIndex } from '../utils/formatters';

interface Props {
  yearPoints: YearPoint[];
}

export function IndexChart({ yearPoints }: Props) {
  if (yearPoints.length < 2) return null;
  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 4 }}>
        Indekser over tid (basis 100 ved startår)
      </h2>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>
        Viser personlig prisindeks, offisiell KPI og nominell lønnsindeks — alle rebassert til 100
        ved startår.
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={yearPoints} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
          <XAxis dataKey="year" />
          <YAxis
            domain={['auto', 'auto']}
            tickFormatter={(v) => fmtIndex(v)}
            width={55}
          />
          <Tooltip
            formatter={(value) => [fmtIndex(Number(value)), String(value)]}
            labelFormatter={(y) => `År ${y}`}
          />
          <Legend />
          <ReferenceLine y={100} stroke="#aaa" strokeDasharray="4 4" />
          <Line
            type="monotone"
            dataKey="W"
            name="Lønn"
            stroke="#1a9d49"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="P"
            name="Din prisindeks"
            stroke="#0075b2"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="O"
            name="Offisiell KPI"
            stroke="#f2d018"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
