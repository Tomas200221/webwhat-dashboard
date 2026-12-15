import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/archivo/wdth.css'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'webwhat? — painel', template: '%s · webwhat?' },
  robots: { index: false, follow: false },
  icons: { apple: '/apple-touch-icon.png' },
}

export const viewport: Viewport = { themeColor: '#121211' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  )
}
