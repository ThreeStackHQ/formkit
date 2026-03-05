import './globals.css';
import type { Metadata } from 'next';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'FormKit — Form Backend for Developers',
  description:
    'Collect form submissions without a backend. Spam protection, file uploads, email notifications, webhooks. Free to start.',
  metadataBase: new URL('https://formkit.threestack.io'),
  openGraph: {
    title: 'FormKit — Form Backend for Developers',
    description: 'Collect form submissions without writing a backend.',
    url: 'https://formkit.threestack.io',
    siteName: 'FormKit',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FormKit — Form Backend for Developers',
    description: 'Collect form submissions without writing a backend.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
