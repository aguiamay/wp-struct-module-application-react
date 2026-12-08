import { safeHttps } from './presentation';

export type Problem = 'configuration' | 'connection' | 'timeout' | 'authentication' | 'authorization'
  | 'missing' | 'invalid' | 'unavailable' | 'unexpected';

export class ApiError extends Error {
  constructor(public readonly problem: Problem) {
    super(problem);
  }
}

export function responseProblem(status: number): Problem {
  switch (status) {
    case 400: return 'invalid';
    case 401: return 'authentication';
    case 403: return 'authorization';
    case 404: return 'missing';
    default: return status >= 500 ? 'unavailable' : 'unexpected';
  }
}

export function apiUrl(base: string, route: string, parts: Record<string, string | number> = {},
  query: Record<string, string | number | undefined> = {}, allowLocalHttp = false) {
  const loopback = allowLocalHttp && /^http:\/\/127\.0\.0\.1(?::\d+)?\//.test(base) && !/[\s\\]/u.test(base);
  const url = URL.parse((loopback ? base : safeHttps(base)) ?? '');
  if (!url) throw new ApiError('configuration');
  if (!url.pathname.replace(/\/$/, '').endsWith('/wp-json/blog-hub/communications/v1') || url.search || url.hash) {
    throw new ApiError('configuration');
  }
  const suffix = route.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = String(parts[key] ?? '');
    if (!value || value === '.' || value === '..') throw new ApiError('invalid');
    return encodeURIComponent(value);
  });
  url.pathname = url.pathname.replace(/\/$/, '') + suffix;
  for (const [key, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(key, String(value));
  return url;
}
