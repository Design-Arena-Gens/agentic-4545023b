import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Web Scraping Agent',
  description: 'Intelligent web scraping tool',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
