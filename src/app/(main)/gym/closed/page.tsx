// app/gym/closed/page.tsx
"use client";

import * as React from "react";
import { Suspense } from "react";

// Force dynamic rendering to avoid static generation issues with Clerk
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;
import {
  Building,
  XCircle,
  Mail,
  Phone,
  Dumbbell,
  Users,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";

function GymClosedContent() {
  const searchParams = useSearchParams();
  const gymName = searchParams.get("gymName");

  return (
    <main
      role="main"
      className="min-h-dvh relative flex items-center justify-center p-4"
      aria-labelledby="status-title"
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-card" />
        <div className="absolute inset-0 opacity-[0.05] [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]">
          <div className="h-full w-full bg-[radial-gradient(40rem_40rem_at_70%_-10%,hsl(var(--primary)/0.4),transparent),radial-gradient(30rem_30rem_at_10%_110%,hsl(var(--accent)/0.3),transparent)]" />
        </div>
      </div>

      <div className="relative z-10 grid w-full max-w-6xl gap-8 lg:grid-cols-2">
        {/* Left: Brand / Value */}
        <section className="hidden lg:flex flex-col justify-center space-y-8 p-8">
          <header className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2">
              <Dumbbell
                aria-hidden
                className="h-8 w-8 text-primary-foreground"
              />
            </div>
            <h1 className="font-heading text-3xl font-bold text-foreground">
              RepSet
            </h1>
          </header>

          <div className="space-y-4">
            <h2 className="font-heading text-4xl font-bold leading-tight text-foreground">
              {gymName ? `${gymName}` : "Gym"} status update
            </h2>
            <p className="font-body text-lg text-muted-foreground">
              We’ll guide you to great alternatives and help with any active
              memberships.
            </p>
          </div>

          <ul className="space-y-6">
            <li className="flex items-start gap-4">
              <div className="rounded-lg bg-accent/10 p-2">
                <Users aria-hidden className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">
                  Find alternatives
                </h3>
                <p className="text-sm text-muted-foreground">
                  Discover nearby gyms that fit your routine.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="rounded-lg bg-accent/10 p-2">
                <Trophy aria-hidden className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">
                  Keep your momentum
                </h3>
                <p className="text-sm text-muted-foreground">
                  Stay on track with seamless transitions.
                </p>
              </div>
            </li>
          </ul>
        </section>

        {/* Right: Status Card */}
        <AnimatePresence mode="wait">
          <motion.section
            key="closed-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="flex items-center justify-center"
          >
            <Card className="w-full max-w-md bg-card/80 backdrop-blur-sm shadow-2xl border-border/50">
              <CardContent className="p-0">
                {/* Mobile brand */}
                <div className="lg:hidden flex items-center justify-center gap-3 border-b border-border/50 p-6">
                  <div className="rounded-lg bg-primary p-2">
                    <Dumbbell
                      aria-hidden
                      className="h-6 w-6 text-primary-foreground"
                    />
                  </div>
                  <h1 className="font-heading text-2xl font-bold text-foreground">
                    RepSet
                  </h1>
                </div>

                <div className="p-6">
                  <div className="mb-6 text-center">
                    <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-destructive/15 flex items-center justify-center">
                      <Building
                        aria-hidden
                        className="w-8 h-8 text-destructive"
                      />
                    </div>
                    <h2
                      id="status-title"
                      className="font-heading text-2xl font-bold text-foreground"
                    >
                      {gymName
                        ? `${gymName} — Permanently Closed`
                        : "Gym Permanently Closed"}
                    </h2>
                    <p className="mt-2 font-body text-muted-foreground">
                      This gym is no longer operating and is permanently closed.
                    </p>
                  </div>

                  {/* Alert */}
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <XCircle
                        aria-hidden
                        className="w-5 h-5 text-destructive mt-0.5"
                      />
                      <div className="text-sm">
                        <p className="font-medium text-destructive mb-1">
                          What this means
                        </p>
                        <p className="text-destructive">
                          Memberships and services are unavailable. If you had
                          an active membership, we’ll assist with refunds or
                          transfers.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-3">
                    <Button asChild className="w-full">
                      <Link href="/explore">Find Alternative Gyms</Link>
                    </Button>
                    <Button variant="outline" asChild className="w-full">
                      <Link href="/">Back to Home</Link>
                    </Button>
                  </div>

                  {/* Support */}
                  <nav className="mt-6 border-t border-border/50 pt-6">
                    <p className="text-xs text-muted-foreground text-center mb-3">
                      Had a membership here? We can help with refunds or
                      transfers.
                    </p>
                    <div className="flex justify-center gap-4 text-xs">
                      <a
                        href="mailto:support@gymplatform.com"
                        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-primary/40 rounded"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Email Support</span>
                      </a>
                      <a
                        href="tel:+1234567890"
                        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-primary/40 rounded"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call Support</span>
                      </a>
                    </div>
                  </nav>
                </div>
              </CardContent>
            </Card>
          </motion.section>
        </AnimatePresence>
      </div>

      {/* Reduced motion */}
      <style jsx global>{`
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.001ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
    </main>
  );
}

export default function GymClosedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      }
    >
      <GymClosedContent />
    </Suspense>
  );
}
