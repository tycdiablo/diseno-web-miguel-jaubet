import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Miguel Jaubet | Representante Comercial',
  description: 'Más de 40 años conectando marcas gastronómicas líderes con comercios de Mar del Plata y la Costa Atlántica. Mutti, Pasta Garofalo y Famiglia Gullo.',
  applicationName: 'Miguel Jaubet',
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fbf9f4',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body className="antialiased">{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
