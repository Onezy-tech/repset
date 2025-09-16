import ServiceWorkerCleanup from "@/components/ServiceWorkerCleanup";
import { ErrorHandlingProvider } from "@/components/providers/ErrorHandlingProvider";
import { GoogleMapsProvider } from "@/components/providers/GoogleMapsProvider";
import Loader from "@/components/ui/Loader";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/lib/errors";
import { TRPCProvider } from "@/trpc/provider";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Repset - Gym Management Platform",
    template: "%s | Repset"
  },
  description: "A modern, full-stack gym management platform built with Next.js 14. Manage memberships, classes, payments, and more.",
  keywords: ["gym management", "fitness", "membership", "workout tracking", "gym software"],
  authors: [{ name: "MAnishSingh13275" }],
  creator: "MAnishSingh13275",
  metadataBase: new URL("https://repset-rust.vercel.app"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://repset-rust.vercel.app",
    title: "Repset - Gym Management Platform",
    description: "A modern, full-stack gym management platform built with Next.js 14",
    siteName: "Repset",
  },
  twitter: {
    card: "summary_large_image",
    title: "Repset - Gym Management Platform",
    description: "A modern, full-stack gym management platform built with Next.js 14",
    creator: "@MAnishSingh13275",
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
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://cdn.jsdelivr.net/npm/remixicon@4.3.0/fonts/remixicon.css"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased h-full">
        <ErrorHandlingProvider>
          <ClerkProvider appearance={{
            cssLayerName: 'clerk',
          }}>
            <TRPCProvider>
              <GoogleMapsProvider>
                <ErrorBoundary>
                  <ServiceWorkerCleanup />
                  <Loader />
                  <div className="h-full">
                    {children}
                  </div>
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
