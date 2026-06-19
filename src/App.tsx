import { useEffect, useMemo, useState } from 'react';
import { fetchSsbData } from './api/ssb';
import { BasketComparisonChart } from './components/BasketComparisonChart';
import { BuyingPowerChart } from './components/BuyingPowerChart';
import { ContributionsChart } from './components/ContributionsChart';
import { Footer } from './components/Footer';
import { IndexChart } from './components/IndexChart';
import { InputPanel } from './components/InputPanel';
import { PriceRankingChart } from './components/PriceRankingChart';
import { SummaryCards } from './components/SummaryCards';
import { useUrlState } from './hooks/useUrlState';
import type { SsbData } from './types';
import { calculate } from './utils/calculations';

export default function App() {
  const { state, setState, copyShareLink } = useUrlState();
  const [data, setData] = useState<SsbData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchSsbData()
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  const result = useMemo(() => {
    if (!data) return null;
    return calculate(state, data);
  }, [state, data]);

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        padding: '24px 16px',
        fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
        color: '#222',
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#274247', marginBottom: 6 }}>
          Personlig KPI-kalkulator
        </h1>
        <p style={{ fontSize: 15, color: '#555', margin: 0 }}>
          Beregn din personlige kjøpekraftutvikling ved å veie SSBs konsumprisindeks med din egen
          forbrukskurv.
        </p>
      </header>

      {loading && (
        <div
          style={{
            padding: 40,
            textAlign: 'center',
            color: '#666',
            background: '#f8f9fa',
            borderRadius: 8,
          }}
        >
          <div style={{ fontSize: 20, marginBottom: 8 }}>⏳</div>
          Henter data fra SSB Statistikkbanken…
        </div>
      )}

      {error && (
        <div
          style={{
            padding: 20,
            background: '#fff3f3',
            border: '1px solid #ffcccc',
            borderRadius: 8,
            color: '#c0392b',
          }}
        >
          <strong>Feil ved henting av data fra SSB:</strong> {error}
          <br />
          <small>Sjekk nettverkstilkobling og prøv å laste siden på nytt.</small>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <InputPanel
            state={state}
            data={data}
            onChange={setState}
            onCopyLink={copyShareLink}
          />

          {state.endYear <= state.startYear && (
            <div
              style={{
                padding: 12,
                background: '#fff8e1',
                border: '1px solid #f2d018',
                borderRadius: 6,
                marginBottom: 16,
                fontSize: 14,
              }}
            >
              ⚠ Sluttår må være etter startår.
            </div>
          )}

          {result ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
              <SummaryCards result={result} />
              <IndexChart yearPoints={result.yearPoints} />
              <BuyingPowerChart yearPoints={result.yearPoints} />
              <ContributionsChart contributions={result.contributions} />
              <BasketComparisonChart basketItems={result.basketItems} />
              <PriceRankingChart
                data={data!}
                level={state.level}
                startYear={state.startYear}
                endYear={state.endYear}
              />
            </div>
          ) : (
            <div
              style={{
                padding: 24,
                background: '#f0f7ff',
                borderRadius: 8,
                color: '#555',
                textAlign: 'center',
              }}
            >
              Fyll inn kurvvekter og periode over for å se resultater.
            </div>
          )}
        </>
      )}

      <Footer />
    </div>
  );
}
