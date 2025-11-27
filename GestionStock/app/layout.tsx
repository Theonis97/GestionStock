import type { Metadata } from 'next'
import { Poppins, Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from './contexts/AuthContext'
import PageTitle from './components/PageTitle'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heading'
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body'
})

export const metadata: Metadata = {
  title: 'Gestion de Stock',
  description:
    'Solution multi-boutiques moderne pour piloter les stocks, les commandes et les équipes en temps réel.'
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <AuthProvider>
      <html lang="fr" data-theme="light">
        <body
          className={`${poppins.variable} ${inter.variable} antialiased bg-base-100 text-base-content`}
        >
          <PageTitle />
          {children}
        </body>
      </html>
    </AuthProvider>
  )
}