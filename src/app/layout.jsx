import './globals.css';
import { AppProvider } from '@/context/AppContext';
import LaunchSplash from '@/components/LaunchSplash';
import RoleSwitcherBar from '@/components/RoleSwitcherBar';
import ToastContainer from '@/components/ToastContainer';

export const metadata = {
  title: 'Dood — Food, minus the queue.',
  description: 'Fast mobile-first ordering, owner kitchen dashboard, and admin overview.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png'
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Dood'
  }
};

export const viewport = {
  themeColor: '#0b0b0d',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-startup-image" href="/icons/splash-iphone.png" />
      </head>
      <body className="min-h-screen flex flex-col bg-[#0b0b0d] text-zinc-100 antialiased">
        <AppProvider>
          <LaunchSplash />
          <RoleSwitcherBar />
          <div className="flex-1 flex flex-col">{children}</div>
          <ToastContainer />
        </AppProvider>
      </body>
    </html>
  );
}
