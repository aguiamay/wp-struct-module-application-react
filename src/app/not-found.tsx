import Link from 'next/link';

export default function NotFound() {
  return <main className="wrap standalone"><h1>Recurso indisponível</h1>
    <p>O endereço ou o recurso solicitado está indisponível para este público.</p>
    <Link prefetch={false} href="/">Voltar à Central de Comunicações</Link>
  </main>;
}
