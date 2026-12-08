import { itemDetail } from '@/features/communications';

export default async function Page({ params }: { params: Promise<{ audience: string; id: string }> }) {
  const { audience, id } = await params;
  return itemDetail('comunicacoes', audience, id);
}
