import { read } from '@/lib/api';
import { ApiError } from '@/lib/http';
import { calendar } from '@/lib/calendar';
import { audiencePath, civilDate, date, localUrl, pageNumber, safeHttps, subjectColor, type Query } from '@/lib/presentation';
import { Share } from '@/components/actions';
import { Editorial, Picture } from '@/components/editorial';
import { LocalLink, Notice, view } from '@/components/shell';
import {
  ActiveLive, CommunicationCard, Highlights, LiveCard, NewsGrid, Pagination, Section, Topic, channels, communicationStates, liveStates,
} from '@/components/cards';

function Breadcrumb({ audience, path, label, current }: { audience: string; path: string; label: string; current: string }) {
  return <nav aria-label="Você está em"><ol className="breadcrumb">
    <li><LocalLink href={audiencePath(audience)}>Início</LocalLink></li>
    <li aria-hidden="true">/</li><li><LocalLink href={audiencePath(audience, path)}>{label}</LocalLink></li>
    <li aria-hidden="true">/</li><li aria-current="page">{current}</li>
  </ol></nav>;
}

export function home(audience: string) {
  return view(audience, async zone => {
    const { data } = await read('/home', { audience });
    return { menu: data.navigation, content: <>
      <h1 className="sr-only">Central de Comunicações</h1>
      <ActiveLive live={data.liveNow} zone={zone} />
      <Section title="Destaques" href={audiencePath(audience, '/noticias')} link="Todas as notícias">
        <Highlights home={data} audience={audience} zone={zone} />
      </Section>
      <Section title="Explore por assunto">
        {data.subjects.length ? <div className="subject-sections">{data.subjects.map(subject => <section key={subject.id} className="subject-row">
          <header><h3><Topic subject={subject} /></h3>
            <LocalLink href={audiencePath(audience, '/assuntos/' + encodeURIComponent(subject.slug))} className="more">Ver assunto</LocalLink></header>
          {subject.news.length ? <ul>{subject.news.map(news => <li key={news.id}>
            <LocalLink href={audiencePath(audience, '/noticias/' + encodeURIComponent(news.slug))}>{news.title}</LocalLink>
          </li>)}</ul> : <span className="minor">Sem notícias para este público</span>}
        </section>)}</div> : <Notice title="Sem assuntos cadastrados">Os assuntos do WordPress aparecerão nesta seção.</Notice>}
      </Section>
      <Section title="Comunicações ao cliente" href={audiencePath(audience, '/comunicacoes')} link="Ver comunicados">
        {data.clientCommunications.length ? <div className="compact-grid">{data.clientCommunications.map(item => <CommunicationCard key={item.id} item={item} audience={audience} heading="h3" />)}</div>
          : <Notice title="Sem comunicações vigentes ou futuras">Consulte a listagem para acessar outros períodos.</Notice>}
      </Section>
      <Section title="Próximas lives" href={audiencePath(audience, '/lives')} link="Ver agenda">
        {data.upcomingLives.length ? <div className="compact-grid">{data.upcomingLives.map(item => <LiveCard key={item.id} item={item} audience={audience} zone={zone} heading="h3" />)}</div>
          : <Notice title="Sem próximas lives">Novas transmissões aparecerão após a publicação no WordPress.</Notice>}
      </Section>
    </> };
  }, true);
}

export function news(audience: string, params: Query, subject?: string) {
  return view(audience, async zone => {
    const page = pageNumber(params);
    if (!page) throw new ApiError('invalid');
    const [topic, list] = await Promise.all([
      subject ? read('/subjects/{slug}', undefined, { slug: subject }) : null,
      read('/news', { audience, subject, page, per_page: 10 }),
    ]);
    const path = audiencePath(audience, subject ? '/assuntos/' + encodeURIComponent(subject) : '/noticias');
    return { content: <>
      {topic && <Breadcrumb audience={audience} path="/noticias" label="Notícias" current={topic.data.name} />}
      <h1>{topic?.data.name ?? 'Notícias'}</h1>
      {topic && <><div className="topic"><span aria-hidden="true" style={{ backgroundColor: subjectColor(topic.data.color) }}/>Assunto</div>
        {topic.data.description && <p>{topic.data.description}</p>}</>}
      <p className="minor">{list.meta.pagination.total} {list.meta.pagination.total === 1 ? 'notícia' : 'notícias'}</p>
      <NewsGrid items={list.data} audience={audience} zone={zone} />
      <Pagination value={list.meta.pagination} path={path} />
    </> };
  });
}

export function article(audience: string, slug: string) {
  return view(audience, async zone => {
    const { data } = await read('/news/{slug}', { audience }, { slug });
    const image = data.featuredImage && safeHttps(data.featuredImage.url) ? data.featuredImage : null;
    const download = safeHttps(data.actions.download?.url);
    return { content: <article>
      <Breadcrumb audience={audience} path="/noticias" label="Notícias" current={data.title} />
      <header className={'detail-top ' + (image ? data.layout === 'side-image' ? 'side' : 'wide' : '')} data-layout={data.layout}>
        <div>
          {data.primarySubject && <LocalLink href={audiencePath(audience, '/assuntos/' + encodeURIComponent(data.primarySubject.slug))}><Topic subject={data.primarySubject} /></LocalLink>}
          <h1>{data.title}</h1>
          {data.excerpt && <p className="lead">{data.excerpt}</p>}
          <time className="minor" dateTime={data.publishedAt}>{date(data.publishedAt, zone, true)}</time>
          {(data.actions.share || download) && <div className="actions">{data.actions.share && <Share title={data.title} />}
            {download && <a href={download} className="button">Abrir PDF</a>}</div>}
        </div>
        {image && <Picture image={image} priority />}
      </header>
      <Editorial content={data.content} />
      {data.subjects.some(item => item.id !== data.primarySubject?.id) && <div className="actions" aria-label="Outros assuntos">
        {data.subjects.filter(item => item.id !== data.primarySubject?.id).map(item => <LocalLink key={item.id} href={audiencePath(audience, '/assuntos/' + encodeURIComponent(item.slug))} className="button"><Topic subject={item} /></LocalLink>)}
      </div>}
    </article> };
  });
}

type CommunicationStatus = keyof typeof communicationStates;
type LiveStatus = keyof typeof liveStates;
function filterStatus<T extends string>(state: Record<T, string>, params: Query): T | undefined {
  if (params.status === undefined) return;
  if (typeof params.status === 'string' && Object.hasOwn(state, params.status)) return params.status as T;
  throw new ApiError('invalid');
}

function Filters({ path, state, active }: { path: string; state: Record<string, string>; active?: string }) {
  return <nav className="filters" aria-label="Filtrar por status">
    <a href={path} aria-current={active ? undefined : 'page'}>Todos</a>
    {Object.entries(state).map(([status, name]) => <a key={status} href={localUrl(path, { status })} aria-current={active === status ? 'page' : undefined}>{name}</a>)}
  </nav>;
}

export function schedule(kind: 'lives' | 'comunicacoes', audience: string, params: Query) {
  return view(audience, async zone => {
    const page = pageNumber(params);
    if (!page) throw new ApiError('invalid');
    const path = audiencePath(audience, '/' + kind);
    const query = { audience, page, per_page: 10 };
    if (kind === 'lives') {
      const status = filterStatus<LiveStatus>(liveStates, params);
      const [list, current] = await Promise.all([read('/lives', { ...query, status }), read('/lives/current', { audience })]);
      return { content: <><h1>Lives</h1><ActiveLive live={current.data} zone={zone} />
        <Filters path={path} state={liveStates} active={status} />
        {list.data.length ? <div className="compact-grid">{list.data.map(item => <LiveCard key={item.id} item={item} audience={audience} zone={zone} />)}</div>
          : <Notice title="Nenhuma live encontrada">Escolha outro estado para consultar a programação.</Notice>}
        <Pagination value={list.meta.pagination} path={path} status={status} /></> };
    }
    const status = filterStatus<CommunicationStatus>(communicationStates, params);
    const list = await read('/client-communications', { ...query, status });
    return { content: <><h1>Comunicações ao cliente</h1>
      <Filters path={path} state={communicationStates} active={status} />
      {list.data.length ? <div className="compact-grid">{list.data.map(item => <CommunicationCard key={item.id} item={item} audience={audience} />)}</div>
        : <Notice title="Nenhuma comunicação encontrada">Escolha outro estado para consultar os comunicados.</Notice>}
      <Pagination value={list.meta.pagination} path={path} status={status} /></> };
  });
}

export function itemDetail(kind: 'lives' | 'comunicacoes', audience: string, id: string) {
  return view(audience, async zone => {
    if (!/^[1-9]\d*$/.test(id)) throw new ApiError('missing');
    if (kind === 'lives') {
      const { data } = await read('/lives/{id}', { audience }, { id });
      const url = safeHttps(data.streamUrl);
      const ics = calendar(data);
      return { content: <article className="detail-body">
        <Breadcrumb audience={audience} path="/lives" label="Lives" current={data.title} />
        <span className="pill">{liveStates[data.status]}</span><h1>{data.title}</h1>
        {data.description && <p>{data.description}</p>}
        <dl><dt>Início</dt><dd><time dateTime={data.startsAt}>{date(data.startsAt, zone, true)}</time></dd>
          <dt>Encerramento</dt><dd><time dateTime={data.endsAt}>{date(data.endsAt, zone, true)}</time></dd>
          <dt>Duração</dt><dd>{data.durationMinutes} min</dd>
          {data.presenter && <><dt>Apresentação</dt><dd>{data.presenter}</dd></>}
        </dl>
        <div className="actions">{url && <a href={url} className="button accent">Assistir à transmissão</a>}
          {ics && <a href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics)} download={'live-' + data.id + '.ics'} className="button">Adicionar ao calendário</a>}</div>
      </article> };
    }
    const { data } = await read('/client-communications/{id}', { audience }, { id });
    return { content: <article className="detail-body">
      <Breadcrumb audience={audience} path="/comunicacoes" label="Comunicados" current={data.title} />
      <span className="pill">{communicationStates[data.status]}</span><h1>{data.title}</h1>
      {data.description && <p>{data.description}</p>}
      <dl>
        {data.startDate && <><dt>Data inicial</dt><dd><time dateTime={data.startDate}>{civilDate(data.startDate)}</time></dd></>}
        {data.endDate && <><dt>Data final</dt><dd><time dateTime={data.endDate}>{civilDate(data.endDate)}</time></dd></>}
        {data.targetDescription && <><dt>Público-alvo</dt><dd>{data.targetDescription}</dd></>}
      </dl>
      <Section title="Peças de comunicação">
        {data.materials.length ? <ul className="materials">{data.materials.map(item => {
          const url = safeHttps(item.reference.url);
          return <li key={item.id}><span className="pill">{channels[item.channel]}</span>
            {url ? <a href={url}>{item.title || (item.referenceType === 'attachment' ? 'Abrir arquivo' : 'Abrir link')}</a>
              : <span>{item.title || 'Referência indisponível'}</span>}
          </li>;
        })}</ul> : <p>Nenhuma peça disponível.</p>}
      </Section>
    </article> };
  });
}
