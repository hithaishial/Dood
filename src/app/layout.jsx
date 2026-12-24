import './globals.css';
import { AppProvider } from '@/context/AppContext';
import LaunchSplash from '@/components/LaunchSplash';
import ToastContainer from '@/components/ToastContainer';

export const metadata = {
  title: 'Dood — Food, minus the queue.',
  description: 'Fast mobile-first campus canteen ordering.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png'
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Dood'
  }
};

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-startup-image" href="/icons/splash-iphone.png" />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased overflow-x-hidden">
        <AppProvider>
          <LaunchSplash />
          <div className="flex-1 flex flex-col">{children}</div>
          <ToastContainer />
        </AppProvider>
      </body>
    </html>
  );
}
