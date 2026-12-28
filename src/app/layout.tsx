import type { Metadata, Viewport } from 'next';
import { DM_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';
import { SalonProvider } from '@/lib/store';
import { AuthProvider } from '@/lib/auth';
import { LoginGate } from '@/components/LoginGate';
import { AppShell } from '@/components/AppShell';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Hair Club — Análise Capilar',
  description:
    'Protótipo demonstrável de análise capilar assistida por IA para o Hair Club, personalizável para cada salão.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Hair Club',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#5B2333',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${dmSans.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased min-h-screen">
        <SalonProvider>
          <AuthProvider>
            <LoginGate>
              <AppShell>{children}</AppShell>
            </LoginGate>
          </AuthProvider>
        </SalonProvider>
      </body>
    </html>
  );
}
