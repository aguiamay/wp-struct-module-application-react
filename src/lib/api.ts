import 'server-only';
import { cache } from 'react';
import type { paths } from '@/types/api.generated';
import { ApiError, apiUrl, responseProblem } from './http';

type Path = keyof paths;
type Reply<P extends Path> = paths[P]['get']['responses'][200]['content']['application/json'];
type Values = Record<string, string | number | undefined>;

export function displayTimezone() {
  const zone = process.env.BLOG_HUB_DISPLAY_TIMEZONE || 'America/Sao_Paulo';
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: zone });
    return zone;
  } catch {
    throw new ApiError('configuration');
  }
}

export async function read<P extends Path>(path: P, query?: Values, params?: Record<string, string | number>): Promise<Reply<P>> {
  const { BLOG_HUB_API_URL: base, BLOG_HUB_API_USER: user, BLOG_HUB_API_PASSWORD: password } = process.env;
  if (!base || !user?.trim() || user.includes(':') || !password?.trim()) throw new ApiError('configuration');
  const allowLocalHttp = process.env.NODE_ENV === 'development' && process.env.BLOG_HUB_ALLOW_LOCAL_HTTP === '1';
  const url = apiUrl(base, path, params, query, allowLocalHttp);
  const signal = AbortSignal.timeout(8000);
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(user + ':' + password).toString('base64') },
      redirect: 'error',
      cache: 'no-store',
      signal,
    });
  } catch {
    throw new ApiError(signal.aborted ? 'timeout' : 'connection');
  }
  if (!response.ok) throw new ApiError(responseProblem(response.status));
  let body: Reply<P>;
  try {
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
    body = await response.json();
  } catch {
    throw new ApiError(signal.aborted ? 'timeout' : 'unexpected');
  }
  if (!body || typeof body !== 'object' || !('data' in body)) throw new ApiError('unexpected');
  const collection = !path.includes('{') && path !== '/home' && path !== '/lives/current';
  if (collection !== Array.isArray(body.data) || (body.data === null && path !== '/lives/current')
    || (body.data !== null && typeof body.data !== 'object')) throw new ApiError('unexpected');
  if (collection && path !== '/navigation') {
    const pagination = 'meta' in body ? body.meta?.pagination : undefined;
    if (!pagination || ![pagination.page, pagination.perPage, pagination.total, pagination.totalPages]
      .every(value => Number.isSafeInteger(value) && value >= 0)) throw new ApiError('unexpected');
  }
  return body;
}

export const audiences = cache(async () => {
  const first = await read('/audiences', { per_page: 50 });
  const result = [...first.data];
  for (let page = 2; page <= Math.min(first.meta.pagination.totalPages, 100); page++) {
    result.push(...(await read('/audiences', { per_page: 50, page })).data);
  }
  return result;
});

export const navigation = cache(async () => (await read('/navigation')).data);
