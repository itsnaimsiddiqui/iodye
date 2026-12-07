import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { DonateProvider } from '@/components/support/DonateContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  metadataBase: new URL('https://iodye.com'),
  title: {
    default: 'iodye — Tools for everyone. Everywhere.',
    template: '%s | iodye',
  },
  description:
    'Chat-first platform for everyday software tools. Simply describe what you want to accomplish, and iodye matches you with the right tool. Private, fast, and secure.',
  keywords: [
    'iodye',
    'tools for everyone',
    'online tools',
    'private tools',
    'word counter',
    'qr code generator',
    'privacy-first tools',
    'everyday utilities',
  ],
  authors: [{ name: 'iodye team', url: 'https://iodye.com' }],
  creator: 'iodye',
  publisher: 'iodye',
  icons: {
    icon: [
      { url: '/brand/iodye-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/iodye-icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/brand/iodye-icon-64.png', sizes: '64x64', type: 'image/png' },
      { url: '/brand/iodye-icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/brand/iodye-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/brand/iodye-icon-180.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'iodye — Tools for everyone. Everywhere.',
    description:
      'Chat-first platform for everyday software tools. Instant, private tools designed for everyone.',
    url: 'https://iodye.com/',
    siteName: 'iodye',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'iodye — 100% Private Browser Software Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'iodye — Tools for everyone. Everywhere.',
    description:
      'Chat-first platform for everyday software tools. Instant, private tools designed for everyone.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#080b11' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Anti-flicker script for dark mode preference */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var stored = localStorage.getItem('iodye-theme');
                if (stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col font-sans bg-[#fafafa] dark:bg-[#080b11] text-slate-900 dark:text-slate-100 transition-colors"
      >
        <ThemeProvider>
          <DonateProvider>
            <Header />
            <main className="flex-1 flex flex-col">{children}</main>
            <Footer />
          </DonateProvider>
        </ThemeProvider>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "zp75aftpqy");
          `}
        </Script>
      </body>
    </html>
  );
}
