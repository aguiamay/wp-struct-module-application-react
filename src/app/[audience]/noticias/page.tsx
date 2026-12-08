import { news } from '@/features/communications';
import type { Query } from '@/lib/presentation';

export default async function Page({ params, searchParams }: { params: Promise<{ audience: string }>; searchParams: Promise<Query> }) {
  const { audience } = await params;
  return news(audience, await searchParams);
}
