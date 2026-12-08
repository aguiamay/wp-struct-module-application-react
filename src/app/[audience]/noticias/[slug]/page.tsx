import { article } from '@/features/communications';

export default async function Page({ params }: { params: Promise<{ audience: string; slug: string }> }) {
  const { audience, slug } = await params;
  return article(audience, slug);
}
