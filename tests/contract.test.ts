import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Editorial } from '../src/components/editorial';
import { apiUrl, ApiError, responseProblem } from '../src/lib/http';
import { cleanInline } from '../src/lib/inline';
import { calendar } from '../src/lib/calendar';
import { civilDate, date, initialAudience, navigationHref, pageNumber, safeHttps, type Entities } from '../src/lib/presentation';

const base = 'https://blog-hub.ddev.site/wp-json/blog-hub/communications/v1';

test('codifies route and query values without changing the configured origin', () => {
  const url = apiUrl(base, '/news/{slug}', { slug: '%e6%95%b0' }, { audience: 'pf&status=active' });
  assert.equal(url.host, 'blog-hub.ddev.site');
  assert.match(url.pathname, /%25e6%2595%25b0$/);
  assert.equal(url.searchParams.get('audience'), 'pf&status=active');
  assert.throws(() => apiUrl(base, '/news/{slug}', { slug: '..' }), ApiError);
  assert.throws(() => apiUrl(base.replace('https:', 'http:'), '/home'), ApiError);
  assert.equal(safeHttps('https://user:pass@example.invalid'), undefined);
  assert.equal(safeHttps('//example.invalid'), undefined);
});

test('distinguishes authentication, authorization, input, missing and server failures', () => {
  assert.deepEqual([400,401,403,404,500,302].map(responseProblem), ['invalid','authentication','authorization','missing','unavailable','unexpected']);
});

test('requires explicit opt-in for HTTP to the IPv4 loopback literal', () => {
  const path = '/wp-json/blog-hub/communications/v1';
  const local = 'http://127.0.0.1:8088' + path;
  assert.throws(() => apiUrl(local, '/audiences'), ApiError);
  assert.equal(apiUrl(local, '/audiences', {}, {}, true).href, local + '/audiences');
  for (const origin of ['http://127.0.0.1.example.invalid', 'http://127.0.0.1:80@other.invalid',
    'http://localhost', 'http://192.168.0.2', 'http://127.0.0.1:99999']) {
    assert.throws(() => apiUrl(origin + path, '/audiences', {}, {}, true), ApiError);
  }
});

test('selects an existing audience and maps semantic menu items', () => {
  const pj = { id: 1, name: 'PJ', slug: 'pj' };
  const pf = { id: 2, name: 'PF', slug: 'pf' };
  assert.equal(initialAudience([pj, pf]), pf);
  assert.equal(initialAudience([pj]), pj);
  assert.equal(initialAudience([]), undefined);
  const item = { id: 1, label: 'Assunto', order: 1 };
  assert.equal(navigationHref({ ...item, type:'subject', destination:'eventos' }, 'private'), '/private/assuntos/eventos');
  assert.equal(navigationHref({ ...item, type:'external', destination:'javascript:void(0)' }, 'pf'), undefined);
  assert.equal(navigationHref({ ...item, type:'route', destination:'desconhecido' }, 'pf'), undefined);
  assert.equal(pageNumber({ page: ['1', '2'] }), undefined);
  assert.equal(pageNumber({ page: '101' }), undefined);
});

test('preserves civil dates and formats UTC in the configured presentation timezone', () => {
  assert.match(civilDate('2026-12-08'), /^8 de dez/);
  assert.match(date('2026-12-08T02:00:00Z', 'America/Sao_Paulo', true), /^7 de dez.*23:00/);
});

test('renders only the inline allowlist', () => {
  const html = cleanInline('<strong>Olá</strong><em>x</em><br><code>1</code><sup>2</sup><a href="https://example.invalid" title="Link">ok</a><a href="javascript:void(0)" onclick="void(0)">texto</a><script>removed</script>');
  assert.match(html, /<strong>Olá<\/strong><em>x<\/em><br\s*\/><code>1<\/code><sup>2<\/sup>/);
  assert.match(html, /href="https:\/\/example\.invalid\/" title="Link"/);
  assert.match(html, /texto/);
  assert.doesNotMatch(html, /javascript|onclick|removed/);
});

test('renders nested lists and table sections and skips unknown blocks', () => {
  const blocks = [
    { type: 'list', ordered: true, start: 4, reversed: true, items: [{ html: 'Pai', children: [{ type: 'list', ordered: false, start: null, reversed: false, items: [{ html: 'Filho', children: [] }] }] }] },
    { type: 'table', caption: '<em>Legenda</em>', head: [[{kind:'header',html:'Cabeça'}]], body: [[{kind:'data',html:'Corpo'}]], foot: [[{kind:'header',html:'Fim'}]] },
    { type: 'future', html: 'omitir' },
  ] as unknown as Entities['ContentBlock'][];
  const html = renderToStaticMarkup(createElement(Editorial, { content: blocks }));
  assert.match(html, /<ol start="4" reversed=""><li>.*<ul><li>/);
  for (const tag of ['<caption>', '<thead>', '<tbody>', '<tfoot>', 'scope="col"']) assert.ok(html.includes(tag));
  assert.doesNotMatch(html, /omitir/);
});

test('generates UTC iCalendar with escaped descriptions and RFC line folding', () => {
  const result = calendar({
    id: 2, slug: 'demo', title: 'Evento; avaliação ' + 'ç'.repeat(90),
    description: 'Primeira linha\nSegunda, linha', status: 'upcoming', presenter:null, audiences:['pf'],
    startsAt:'2026-12-08T10:00:00Z', endsAt:'2026-12-08T11:00:00Z', publishedAt:'2026-12-07T10:00:00Z',
    durationMinutes:60, streamUrl:'https://example.invalid/live',
  })!;
  assert.match(result, /DTSTART:20261208T100000Z\r\nDTEND:20261208T110000Z/);
  assert.match(result, /DESCRIPTION:Primeira linha\\nSegunda\\, linha/);
  assert.ok(result.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});
