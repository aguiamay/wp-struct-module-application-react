import type { ReactNode } from 'react';
import { audiencePath, civilDate, date, localUrl, safeHttps, subjectColor, type Entities } from '@/lib/presentation';
import { LocalLink, Notice } from './shell';
import { Picture } from './editorial';
import styles from './cards.module.css';

export const communicationStates = { upcoming: 'A iniciar', active: 'Vigente', finished: 'Encerrada' };
export const liveStates = { upcoming: 'Agendada', live: 'Em andamento', finished: 'Encerrada' };
export const channels = { email: 'Email', push: 'Push', whatsapp: 'WhatsApp' };

export function Section({ title, href, link, children }: { title: string; href?: string; link?: string; children: ReactNode }) {
  return <section className="section"><div className="section-heading"><h2>{title}</h2>
    {href && link && <LocalLink href={href} className="more">{link}</LocalLink>}
  </div>{children}</section>;
}

export function Topic({ subject }: { subject: Entities['Subject'] }) {
  return <span className="topic"><span aria-hidden="true" style={{ backgroundColor: subjectColor(subject.color) }}/>{subject.name}</span>;
}

type CardHeading = 'h2' | 'h3';

function NewsCard({ news, audience, zone, heading: Heading, hero = false }: { news: Entities['NewsSummary']; audience: string; zone: string; heading: CardHeading; hero?: boolean }) {
  return <article className={hero ? styles.hero : styles.card}>
    <LocalLink href={audiencePath(audience, '/noticias/' + encodeURIComponent(news.slug))} className={styles.cardLink}>
      <div className={styles.visual}>{news.featuredImage && <Picture image={news.featuredImage} priority={hero} />}</div>
      <div className={styles.body}>
        {news.primarySubject && <Topic subject={news.primarySubject} />}
        <Heading>{news.title}</Heading>
        {news.excerpt && <p>{news.excerpt}</p>}
        <time dateTime={news.publishedAt}>{date(news.publishedAt, zone)}</time>
      </div>
    </LocalLink>
  </article>;
}

export function NewsGrid({ items, audience, zone }: { items: Entities['NewsSummary'][]; audience: string; zone: string }) {
  if (!items.length) return <Notice title="Nenhuma notícia encontrada">Quando houver notícias para esta seleção, elas aparecerão aqui.</Notice>;
  return <div className={styles.grid}>{items.map(news => <NewsCard key={news.id} news={news} audience={audience} zone={zone} heading="h2" />)}</div>;
}

export function Highlights({ home, audience, zone }: { home: Entities['Home']; audience: string; zone: string }) {
  const { primary, secondary } = home.highlights;
  if (!primary && !secondary.length) return <Notice title="Sem destaques para este público">As notícias em destaque aparecerão aqui quando estiverem disponíveis.</Notice>;
  return <div className={primary && secondary.length ? styles.highlights : styles.highlightsSingle}>
    {primary && <NewsCard news={primary} audience={audience} zone={zone} heading="h3" hero />}
    {!!secondary.length && <div className={styles.secondary}>{secondary.map(news => <NewsCard key={news.id} news={news} audience={audience} zone={zone} heading="h3" />)}</div>}
  </div>;
}

export function CommunicationCard({ item, audience, heading: Heading = 'h2' }: { item: Entities['ClientCommunication']; audience: string; heading?: CardHeading }) {
  return <article className={styles.compact}>
    <span className="pill">{communicationStates[item.status]}</span>
    <Heading><LocalLink href={audiencePath(audience, '/comunicacoes/' + item.id)}>{item.title}</LocalLink></Heading>
    {item.description && <p>{item.description}</p>}
    <div className="minor">{[civilDate(item.startDate), civilDate(item.endDate)].filter(Boolean).join(' a ')}</div>
  </article>;
}

export function LiveCard({ item, audience, zone, heading: Heading = 'h2' }: { item: Entities['Live']; audience: string; zone: string; heading?: CardHeading }) {
  return <article className={styles.compact}>
    <span className="pill">{liveStates[item.status]}</span>
    <Heading><LocalLink href={audiencePath(audience, '/lives/' + item.id)}>{item.title}</LocalLink></Heading>
    <time className="minor" dateTime={item.startsAt}>{date(item.startsAt, zone, true)}</time>
    {item.presenter && <p>{item.presenter}</p>}
  </article>;
}

export function ActiveLive({ live, zone }: { live: Entities['Live'] | null; zone: string }) {
  if (!live) return null;
  const url = safeHttps(live.streamUrl);
  return <aside className={styles.live} aria-label="Live em andamento">
    <div><span className={styles.onAir}><i aria-hidden="true"/> Live em andamento</span>
      <strong>{live.title}</strong><span>{date(live.startsAt, zone, true)}{live.presenter && ' · ' + live.presenter}</span></div>
    {url && <a className="button accent" href={url}>Assistir à transmissão</a>}
  </aside>;
}

export function Pagination({ value, path, status }: { value: Entities['Pagination']; path: string; status?: string }) {
  const max = Math.min(value.totalPages, 100);
  if (max < 2 && value.page <= 1) return null;
  const link = (page: number) => localUrl(path, { page, status });
  const pages = [...new Set([1, value.page - 1, value.page, value.page + 1, max])].filter(p => p >= 1 && p <= max).sort((a,b) => a-b);
  return <nav aria-label="Paginação" className="pagination">
    {value.page > 1 && <LocalLink href={link(Math.max(1, Math.min(max, value.page - 1)))}>Anterior</LocalLink>}
    {pages.map((page, i) => <span key={page}>{i > 0 && page - pages[i - 1] > 1 && <span aria-hidden="true">… </span>}
      {page === value.page ? <span className="selected-page" aria-current="page">{page}</span> : <LocalLink href={link(page)}>{page}</LocalLink>}</span>)}
    {value.page < max && <LocalLink href={link(value.page + 1)}>Próxima</LocalLink>}
  </nav>;
}
