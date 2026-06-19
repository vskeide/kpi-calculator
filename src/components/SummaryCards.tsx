import type { CalcResult } from '../types';
import { fmtPct } from '../utils/formatters';

interface Props {
  result: CalcResult;
}

interface CardProps {
  label: string;
  value: string;
  highlight?: 'positive' | 'negative' | 'neutral';
  sub?: string;
}

function Card({ label, value, highlight, sub }: CardProps) {
  const color =
    highlight === 'positive'
      ? '#1a9d49'
      : highlight === 'negative'
        ? '#c0392b'
        : '#274247';
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e0e0e0',
        borderRadius: 8,
        padding: '16px 20px',
        minWidth: 160,
        flex: '1 1 160px',
      }}
    >
      <div style={{ fontSize: 13, color: '#666', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export function SummaryCards({ result }: Props) {
  const {
    personalInflation,
    officialInflation,
    wageGrowth,
    realWageChange,
    realWageChangeOfficial,
  } = result;

  const verdict = realWageChange > 0 ? 'positive' : realWageChange < 0 ? 'negative' : 'neutral';

  return (
    <div>
      <h2 style={{ fontSize: 18, color: '#274247', marginBottom: 12 }}>Oppsummering</h2>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <Card
          label="Din personlige inflasjon"
          value={fmtPct(personalInflation)}
          highlight={personalInflation > officialInflation ? 'negative' : 'positive'}
          sub="Basert på din kurv"
        />
        <Card
          label="Offisiell KPI"
          value={fmtPct(officialInflation)}
          highlight="neutral"
          sub="Totalindeks SSB"
        />
        <Card
          label="Nominell lønnsvekst"
          value={fmtPct(wageGrowth)}
          highlight="neutral"
          sub="Over perioden"
        />
        <Card
          label="Realkjøpekraft (din kurv)"
          value={fmtPct(realWageChange)}
          highlight={verdict}
          sub={realWageChange >= 0 ? '✓ Kjøpekraft økt' : '✗ Kjøpekraft falt'}
        />
        <Card
          label="Realkjøpekraft (offisiell)"
          value={fmtPct(realWageChangeOfficial)}
          highlight={realWageChangeOfficial >= 0 ? 'positive' : 'negative'}
          sub="Med offisiell KPI"
        />
      </div>
      <p style={{ fontSize: 13, color: '#555', margin: 0 }}>
        {realWageChange > 0
          ? `Din kjøpekraft økte med ${fmtPct(realWageChange)} — lønnen din steg raskere enn din personlige inflasjon.`
          : realWageChange < 0
            ? `Din kjøpekraft falt med ${fmtPct(Math.abs(realWageChange))} — prisene i din kurv steg raskere enn lønnen.`
            : 'Din kjøpekraft holdt seg stabil i perioden.'}
      </p>
    </div>
  );
}
