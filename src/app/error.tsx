'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap standalone"><h1>Consulta indisponível</h1>
    <p>Ocorreu um erro ao apresentar esta página.</p>
    <button className="button" onClick={reset}>Tentar novamente</button>
  </main>;
}
