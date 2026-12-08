import { redirect } from 'next/navigation';
import { audiences } from '@/lib/api';
import { audiencePath, initialAudience } from '@/lib/presentation';
import { Failure, Notice } from '@/components/shell';

export default async function Page() {
  let audience;
  try {
    audience = initialAudience(await audiences());
  } catch (error) {
    return <Failure error={error} />;
  }
  if (audience) redirect(audiencePath(audience.slug));
  return <main className="wrap standalone"><h1>Central de Comunicações</h1><Notice title="Nenhum público cadastrado">
    Cadastre um público no WordPress para acessar a central.
  </Notice></main>;
}
