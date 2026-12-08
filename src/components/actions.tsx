'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AudienceSelect({ active, names }: { active: string; names: { slug: string; name: string }[] }) {
  const router = useRouter();
  return <label className="audience-control">
    <span>Público</span>
    <select value={active} onChange={event => router.push('/' + encodeURIComponent(event.target.value))}>
      {names.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
    </select>
  </label>;
}

export function Share({ title }: { title: string }) {
  const [status, setStatus] = useState('');
  async function share() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copiado.');
    } catch {
      setStatus('Copie o endereço na barra do navegador.');
    }
  }
  return <span className="share">
    <button className="button" onClick={share}>Compartilhar</button>
    <span role="status">{status}</span>
  </span>;
}
