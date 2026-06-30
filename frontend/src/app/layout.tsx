import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Script from 'next/script'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'RFID Card Management System - SGT University',
  description: 'Comprehensive RFID ID Card Management System for SGT University',
  keywords: 'RFID, ID Cards, University, Student Cards, Faculty Cards, Staff Cards',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Generate timestamp for cache busting
  const cacheBuster = Date.now();
  
  return (
    <html lang="en">
      <head>
        {/* Aggressive cache control for network devices */}
        <meta httpEquiv="Cache-Control" content="no-cache, no-store, must-revalidate, max-age=0" />
        <meta httpEquiv="Pragma" content="no-cache" />
        <meta httpEquiv="Expires" content="0" />
        {/* Load backend URL config BEFORE any other scripts */}
        <script src={`/config.js?v=${cacheBuster}`} />
      </head>
      <body className={inter.className}>
        {/* Clear any service workers and cached scripts */}
        <Script id="cache-buster" strategy="beforeInteractive">
          {`
            // Clear all service workers
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.getRegistrations().then(function(registrations) {
                for (let registration of registrations) {
                  registration.unregister();
                  console.log('[Cache Buster] Unregistered service worker');
                }
              });
            }
            // Log the current host for debugging
            console.log('[App] Running on hostname:', window.location.hostname);
            console.log('[App] Backend should be at:', window.location.protocol + '//' + window.location.hostname + ':5000/api');
          `}
        </Script>
        <div id="root">
          {children}
        </div>
      </body>
    </html>
  )
}