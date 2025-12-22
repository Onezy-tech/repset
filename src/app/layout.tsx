import ServiceWorkerCleanup from "@/components/ServiceWorkerCleanup";
import { ErrorHandlingProvider } from "@/components/providers/ErrorHandlingProvider";
import { GoogleMapsProvider } from "@/components/providers/GoogleMapsProvider";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/lib/errors";
import { TRPCProvider } from "@/trpc/provider";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = (() => {
  const env = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (env) return env;

  if (process.env.NODE_ENV === "development") return "http://localhost:3000";

  return "https://repset.in";
})();

export const metadata: Metadata = {
  title: {
    default: "Repset - Gym Management Platform",
    template: "%s | Repset",
  },
  description:
    "A modern, full-stack gym management platform built with Next.js 14. Manage memberships, classes, payments, and more.",
  keywords: [
    "gym management",
    "fitness",
    "membership",
    "workout tracking",
    "gym software",
  ],
  authors: [{ name: "Onezy-tech" }],
  creator: "Onezy-tech",
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    title: "Repset - Gym Management Platform",
    description:
      "A modern, full-stack gym management platform built with Next.js 14",
    siteName: "Repset",
  },
  twitter: {
    card: "summary_large_image",
    title: "Repset - Gym Management Platform",
    description:
      "A modern, full-stack gym management platform built with Next.js 14",
    creator: "@Onezy-tech",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#000000" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="RepSet" />
        
        {/* iOS viewport settings to handle dynamic island, notch, and safe areas */}
        <meta 
          name="viewport" 
          content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no, maximum-scale=1" 
        />

        <link rel="apple-touch-icon" href="/icons/apple-icon-180.png" />

        {/* Keep this for guaranteed detection while debugging */}
        <link rel="manifest" href="/manifest.json" />

        <link
          href="https://cdn.jsdelivr.net/npm/remixicon@4.3.0/fonts/remixicon.css"
          rel="stylesheet"
        />
      </head>

      <body className="antialiased h-full">
        <ErrorHandlingProvider>
          <ClerkProvider>
            <TRPCProvider>
              <GoogleMapsProvider>
                <ErrorBoundary>
                  <ServiceWorkerCleanup />
                  <div className="h-full">{children}</div>
                  <Toaster richColors position="top-right" />
                </ErrorBoundary>
              </GoogleMapsProvider>
            </TRPCProvider>
          </ClerkProvider>
        </ErrorHandlingProvider>
      </body>
    </html>
  );
}
