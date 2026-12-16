import ServiceWorkerCleanup from "@/components/ServiceWorkerCleanup";
import { ErrorHandlingProvider } from "@/components/providers/ErrorHandlingProvider";
import { GoogleMapsProvider } from "@/components/providers/GoogleMapsProvider";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/lib/errors";
import { generateOrganizationSchema, generateWebsiteSchema } from "@/lib/seo";
import { TRPCProvider } from "@/trpc/provider";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

const SITE_URL = (() => {
  const env = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (env) return env;

  if (process.env.NODE_ENV === "development") return "http://localhost:3000";

  return "https://repset.in";
})();

export const metadata: Metadata = {
  title: {
    default: "Repset - Modern Gym Management Platform",
    template: "%s | Repset",
  },
  description:
    "Transform your gym with Repset - the all-in-one gym management platform. Manage memberships, track workouts, process payments, and grow your fitness business with ease.",
  keywords: [
    "gym management software",
    "fitness center management",
    "gym membership system",
    "workout tracking",
    "gym payment processing",
    "fitness business software",
    "gym CRM",
    "member management",
  ],
  authors: [{ name: "Repset Team" }],
  creator: "Repset",
  publisher: "Repset",
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    title: "Repset - Modern Gym Management Platform",
    description:
      "Transform your gym with Repset - the all-in-one gym management platform. Manage memberships, track workouts, process payments, and grow your fitness business.",
    siteName: "Repset",
    images: [
      {
        url: `${SITE_URL}/images/og-default.jpeg`,
        width: 1200,
        height: 630,
        alt: "Repset - Gym Management Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Repset - Modern Gym Management Platform",
    description:
      "Transform your gym with Repset - the all-in-one gym management platform.",
    creator: "@repset",
    site: "@repset",
    images: [`${SITE_URL}/images/twitter-default.jpeg`],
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
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Generate structured data
  const organizationSchema = generateOrganizationSchema();
  const websiteSchema = generateWebsiteSchema();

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

        {/* Structured Data - Organization */}
        <Script
          id="organization-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={organizationSchema}
          strategy="beforeInteractive"
        />

        {/* Structured Data - Website */}
        <Script
          id="website-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={websiteSchema}
          strategy="beforeInteractive"
        />

        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-J05C8G72RE"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-J05C8G72RE');
          `}
        </Script>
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
