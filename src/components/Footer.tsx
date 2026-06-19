export function Footer() {
  return (
    <footer
      style={{
        marginTop: 48,
        padding: '20px 0',
        borderTop: '1px solid #e0e0e0',
        fontSize: 13,
        color: '#666',
      }}
    >
      <p style={{ marginBottom: 6 }}>
        <strong>Datakilde:</strong> Statistisk sentralbyrå (SSB),{' '}
        <a
          href="https://www.ssb.no/statbank/table/14700"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#0075b2' }}
        >
          Tabell 14700 — Konsumprisindeks etter vare- og tjenestegruppe (COICOP), måned
        </a>
        . Lisens: CC BY 4.0.
      </p>
      <p style={{ marginBottom: 6 }}>
        <strong>Metodekaveat:</strong> Beregningene bruker en fast kurv (Laspeyres-type approksimering).
        Vektene holdes konstante over perioden, og substitusjon og kvalitetsendringer er ikke hensyntatt.
        Resultatet er en forenklet indikator, ikke en nøyaktig personlig prisvekstmåling.
      </p>
      <p style={{ margin: 0 }}>
        Bygget med React, Vite, Recharts og SSB PxWebAPI v2.
      </p>
    </footer>
  );
}
