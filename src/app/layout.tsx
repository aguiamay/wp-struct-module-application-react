import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Central de Comunicações',
  description: 'Aplicação local de referência do Blog Hub.',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
