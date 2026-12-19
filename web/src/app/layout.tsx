'use client'

import './globals.css'
import { ThemeProvider } from 'next-themes'
import { AuthProvider } from '@/components/layout/auth-provider'
import { Sidebar } from '@/components/layout/sidebar'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Cadence</title>
        <meta name="description" content="Configurable project management tool" />
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthProvider>
            <div className="flex min-h-screen">
              <Sidebar />
              <main className="flex-1 lg:ml-64">
                {children}
              </main>
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
