import { news } from '@/features/communications';
import type { Query } from '@/lib/presentation';

export default async function Page({ params, searchParams }: { params: Promise<{ audience: string; slug: string }>; searchParams: Promise<Query> }) {
  const { audience, slug } = await params;
  return news(audience, await searchParams, slug);
}
