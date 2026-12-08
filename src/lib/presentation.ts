import type { components } from '@/types/api.generated';

export type Entities = components['schemas'];
export type Query = Record<string, string | string[] | undefined>;

export function safeHttps(value: string | null | undefined): string | undefined {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\\]/u.test(value)) return;
  try {
    const url = new URL(value);
    if (!url.username && !url.password && url.hostname) return url.href;
  } catch { /* Invalid URL. */ }
}

export function audiencePath(audience: string, tail = '') {
  return '/' + encodeURIComponent(audience) + tail;
}

export function navigationHref(item: Entities['NavigationItem'], audience: string): string | undefined {
  if (item.type === 'route' && item.destination === 'home') return audiencePath(audience);
  if (item.type === 'subject') return audiencePath(audience, '/assuntos/' + encodeURIComponent(item.destination));
  if (item.type === 'external') return safeHttps(item.destination);
}

export function initialAudience(list: Entities['AudienceItem'][]) {
  return list.find(item => item.slug === 'pf') ?? list[0];
}

export function date(value: string | null, timeZone: string, withTime = false) {
  if (!value) return '';
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}), timeZone,
  }).format(parsed);
}

export function civilDate(value: string | null) {
  return date(value, 'UTC');
}

export function pageNumber(params: Query): number | undefined {
  if (params.page === undefined) return 1;
  if (typeof params.page === 'string' && /^(?:[1-9][0-9]?|100)$/.test(params.page)) return Number(params.page);
}

export function localUrl(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') query.set(key, String(value));
  return query.size ? path + '?' + query : path;
}

export function subjectColor(value: string) {
  return /^#[a-f0-9]{6}$/i.test(value) ? value : '#64748b';
}
