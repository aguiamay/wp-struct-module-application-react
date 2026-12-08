import { home } from '@/features/communications';

export default async function Page({ params }: { params: Promise<{ audience: string }> }) {
  const { audience } = await params;
  return home(audience);
}
