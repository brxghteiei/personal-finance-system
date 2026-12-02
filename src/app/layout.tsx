import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import '@fontsource-variable/noto-sans-thai'
import { AppHeader, AppToolbar } from '@/components/finance/app-header'
import { FinanceProvider } from '@/components/finance/finance-provider'
import { GuidedTour } from '@/components/finance/guided-tour'
import { ThemeProvider } from '@/components/theme-provider'
import { getCurrentUser } from '@/lib/auth/session'
import './globals.css'

export const metadata: Metadata = {
  title: 'Personal Finance System',
  description: 'ระบบจัดการการเงินส่วนบุคคล',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#11191b',
}

const PUBLIC_AUTH_PATHS = new Set(['/login', '/terms', '/privacy'])

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers()
  const pathname = requestHeaders.get('x-pathname') ?? '/'
  const publicAuthPage = PUBLIC_AUTH_PATHS.has(pathname)
  const user = publicAuthPage ? null : await getCurrentUser()
  if (!publicAuthPage && !user) redirect('/login')

  return (
    <html lang="th" className={`${GeistSans.variable} ${GeistMono.variable} bg-background`} suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider key={user?.id ?? 'public'} storageKey={user ? `ledgerly:theme:${user.id}` : 'ledgerly:theme:public'} attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          {publicAuthPage ? (
            children
          ) : (
            <FinanceProvider>
              <div className="flex min-h-dvh">
                <AppHeader />
                <div className="min-w-0 flex-1">
                  <AppToolbar />
                  {children}
                </div>
              </div>
              <GuidedTour />
            </FinanceProvider>
          )}
        </ThemeProvider>
      </body>
    </html>
  )
}
