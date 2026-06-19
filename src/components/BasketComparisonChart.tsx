import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { BasketItem } from '../types';
import { fmtNum } from '../utils/formatters';

interface Props {
  basketItems: BasketItem[];
}

export function BasketComparisonChart({ basketItems }: Props) {
  if (basketItems.length === 0) return null;

  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 4 }}>
        Din kurv vs. nasjonal kurv
      </h2>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>
        Sammenligner din vektandel per kategori (%) med SSBs nasjonale vekter. Tall i parentes viser
        prisvekst i perioden.
      </p>
      <ResponsiveContainer width="100%" height={Math.max(220, basketItems.length * 30)}>
        <BarChart
          data={basketItems}
          layout="vertical"
          margin={{ top: 0, right: 80, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
          <XAxis type="number" tickFormatter={(v) => `${fmtNum(v)}%`} />
          <YAxis
            type="category"
            dataKey="label"
            width={280}
            tick={{ fontSize: 12 }}
          />
          <Tooltip
            formatter={(value, name, props) => {
              const item = (props as { payload?: BasketItem }).payload;
              const extra = name === 'Din andel (%)' && item ? ` (prisvekst: ${fmtNum(item.priceGrowth)}%)` : '';
              return [`${fmtNum(Number(value))}%${extra}`, String(name)];
            }}
          />
          <Legend />
          <Bar dataKey="userShare" name="Din andel (%)" fill="#1a9d49" />
          <Bar dataKey="nationalShare" name="Nasjonal andel (%)" fill="#0075b2" opacity={0.6} />
        </BarChart>
      </ResponsiveContainer>
      <p style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
        Nasjonale vekter er tilgjengelig på divisjonsnivå (COICOP 2-siffer). Finer granularitet
        viser kun din kurv.
      </p>
    </div>
  );
}
