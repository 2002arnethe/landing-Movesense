import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Movesense — Telerehabilitación Inteligente',
  description: 'Plataforma de telerehabilitación con visión artificial para Perú',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
