import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { ServiceWorker } from '@/components/ServiceWorker';
import { ToastProvider } from '@/components/Toast';

export const metadata: Metadata = {
  title: 'Gym Management System',
  description: 'Manage members, attendance, payments, accounting and reports.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'GymMS' },
};

export const viewport: Viewport = {
  themeColor: '#15743e',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
