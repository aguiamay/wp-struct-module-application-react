import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { audiences, displayTimezone, navigation } from '@/lib/api';
import { ApiError, type Problem } from '@/lib/http';
import { audiencePath, navigationHref, type Entities } from '@/lib/presentation';
import { AudienceSelect } from './actions';

export function LocalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <Link href={href} className={className} prefetch={false}>{children}</Link>;
}

const problems: Record<Problem, string> = {
  configuration: 'Confira as variáveis privadas da API e o fuso de apresentação na configuração local.',
  connection: 'Confira se o WordPress está disponível e se a CA do DDEV é confiável para o Node.js.',
  timeout: 'O WordPress demorou para responder. Recarregue a página para tentar novamente.',
  authentication: 'O WordPress recusou a credencial configurada para esta demonstração.',
  authorization: 'A conta configurada precisa de permissão para consultar a API.',
  missing: 'O recurso está indisponível para este público.',
  invalid: 'Confira os filtros e a página solicitada.',
  unavailable: 'O WordPress está temporariamente indisponível.',
  unexpected: 'A API devolveu uma resposta inesperada. Tente novamente em instantes.',
};

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return <div className="notice"><strong>{title}</strong><p>{children}</p></div>;
}

export function Failure({ error }: { error: unknown }) {
  const problem = error instanceof ApiError ? error.problem : 'unexpected';
  return <main className="wrap standalone">
    <LocalLink href="/">Central de Comunicações</LocalLink>
    <h1>{problem === 'invalid' ? 'Parâmetros inválidos' : 'Consulta indisponível'}</h1>
    <Notice title="A consulta não foi concluída">{problems[problem]}</Notice>
  </main>;
}

export async function view(audience: string, load: (zone: string) => Promise<{ content: ReactNode; menu?: Entities['NavigationItem'][] }>, home = false) {
  try {
    const zone = displayTimezone();
    const [catalog, result, menu] = await Promise.all([
      audiences(),
      load(zone).catch(error => ({ error } as const)),
      home ? Promise.resolve([]) : navigation(),
    ]);
    const active = catalog.find(item => item.slug === audience);
    if (!active || ('error' in result && result.error instanceof ApiError && result.error.problem === 'missing')) {
      return <Missing />;
    }
    if ('error' in result) throw result.error;
    const links = (result.menu ?? menu).flatMap(item => {
      const href = navigationHref(item, audience);
      return href ? [{ href, item }] : [];
    });
    const path = audiencePath(audience);
    return <>
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <header className="header">
        <div className="wrap header-line">
          <LocalLink href={path} className="brand"><span aria-hidden="true" className="brand-mark"><i/><i/><i/></span>Central de Comunicações</LocalLink>
          <div className="header-controls"><span className="reference">Demonstração local</span>
            <AudienceSelect active={audience} names={catalog.map(({ slug, name }) => ({ slug, name }))} />
          </div>
        </div>
        <div className="nav-frame"><div className="wrap nav-line">
          {links.length > 0 && <nav aria-label="Menu editorial">{links.map(({ href, item }) => item.type === 'external'
            ? <a key={item.id} href={href}>{item.label}</a>
            : <LocalLink key={item.id} href={href}>{item.label}</LocalLink>)}</nav>}
          <nav aria-label="Coleções"><LocalLink href={path + '/noticias'}>Notícias</LocalLink><LocalLink href={path + '/comunicacoes'}>Comunicados</LocalLink><LocalLink href={path + '/lives'}>Lives</LocalLink></nav>
        </div></div>
      </header>
      <main className="wrap main" id="conteudo">{result.content}</main>
      <footer className="wrap footer">Central de Comunicações <span>Aplicação de referência</span></footer>
    </>;
  } catch (error) {
    return <Failure error={error} />;
  }
}

function Missing(): never {
  notFound();
}
