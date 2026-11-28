import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import './admin-ai.css'

export const metadata: Metadata = {
  title: 'Miguel Ángel Jaubet | Representante Comercial',
  description: 'Representación comercial de Mutti, Pasta Garofalo y Famiglia Gullo en Mar del Plata y zona. Catálogo, precios y contacto directo con Miguel Ángel Jaubet.',
  applicationName: 'Miguel Ángel Jaubet',
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
  openGraph: {
    title: 'Miguel Ángel Jaubet | Representante Comercial',
    description: 'Catálogo y ofertas de Mutti, Pasta Garofalo y Famiglia Gullo en Mar del Plata y zona.',
    locale: 'es_AR',
    type: 'website',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#bd202b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body className="antialiased">{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
