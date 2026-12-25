import { Space_Grotesk, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { NavCatalogProvider } from '@/components/layout/NavCatalogContext.jsx';
import { loadNavCatalog } from '@/lib/navCatalog.js';
import './globals.css';
import './commandatlas-responsive.css';

// Variable font loading avoids Google Fonts /l/font extensionless URLs in Next 14 while covering 400/500/600/700.
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-ui',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'CommandAtlas',
  description: 'Offline-first, curated developer command reference platform.',
  manifest: '/manifest.json',
  applicationName: 'CommandAtlas',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CommandAtlas',
  },
  icons: {
    icon: [
      { url: '/icons/logo-mark.svg?v=2', type: 'image/svg+xml' },
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: [{ url: '/icons/logo-mark.svg?v=2', type: 'image/svg+xml' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport = {
  themeColor: '#0b0b0c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }) {
  const enableSW = process.env.NEXT_PUBLIC_ENABLE_SW !== 'false';
  const navCatalog = await loadNavCatalog();

  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="CommandAtlas" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var r=document.documentElement;var raw=localStorage.getItem('ca_display_prefs');if(raw){var p=JSON.parse(raw);if(p.textSize)r.dataset.textSize=p.textSize;if(p.density)r.dataset.density=p.density;if(p.effects)r.dataset.effects=p.effects;if(p.reducedMotion)r.dataset.reducedMotion='reduce';if(p.highContrast)r.dataset.contrast='high';}if((typeof navigator.deviceMemory==='number'&&navigator.deviceMemory<=2)||(typeof navigator.hardwareConcurrency==='number'&&navigator.hardwareConcurrency<=2)||(navigator.connection&&navigator.connection.saveData)){r.dataset.effects='off';}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <NavCatalogProvider catalog={navCatalog}>{children}</NavCatalogProvider>
        {enableSW && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js').catch(function() {});
                  });
                }
              `,
            }}
          />
        )}
      </body>
    </html>
  );
}
