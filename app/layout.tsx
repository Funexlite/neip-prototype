import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Bricolage_Grotesque, Source_Sans_3 } from 'next/font/google';
import 'leaflet/dist/leaflet.css';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Source_Sans_3({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: 'Nigeria Energy Intelligence Platform (prototype)',
  description: 'Prototype dashboard comparing electricity access and energy indicators across Nigerian states. Demo data, not official statistics.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <div className="wrap header-row">
            <a href="/" className="brand">Nigeria Energy Intelligence</a>
            <nav aria-label="Primary">
              <a href="/">Dashboard</a>
              <a href="/admin">Admin</a>
            </nav>
          </div>
        </header>
        <div className="demo-banner" role="note">
          <div className="wrap">
            <strong>Demo data — not official statistics.</strong> Every figure here is synthetic and exists only to test this prototype.
          </div>
        </div>
        <main id="main" className="wrap">{children}</main>
        <footer className="wrap site-footer">
          NEIP prototype. State positions are approximate reference points, not boundaries.
        </footer>
      </body>
    </html>
  );
}
