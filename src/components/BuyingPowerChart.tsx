import {
  AreaChart,
  Area,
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

export function BuyingPowerChart({ yearPoints }: Props) {
  if (yearPoints.length < 2) return null;
  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 4 }}>
        Reell kjøpekraft over tid
      </h2>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>
        Over 100 betyr at kjøpekraften har økt sammenlignet med startåret. Under 100 betyr at
        kjøpekraften har falt.
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={yearPoints} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="gradR" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1a9d49" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#1a9d49" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradRo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0075b2" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#0075b2" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
          <XAxis dataKey="year" />
          <YAxis
            domain={['auto', 'auto']}
            tickFormatter={(v) => fmtIndex(v)}
            width={55}
          />
          <Tooltip
            formatter={(value, name) => [fmtIndex(Number(value)), String(name)]}
            labelFormatter={(y) => `År ${y}`}
          />
          <Legend />
          <ReferenceLine y={100} stroke="#aaa" strokeDasharray="4 4" label={{ value: '100', position: 'right', fontSize: 11 }} />
          <Area
            type="monotone"
            dataKey="R"
            name="Din kjøpekraft"
            stroke="#1a9d49"
            fill="url(#gradR)"
            strokeWidth={2}
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="Ro"
            name="Kjøpekraft (offisiell KPI)"
            stroke="#0075b2"
            fill="url(#gradRo)"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
