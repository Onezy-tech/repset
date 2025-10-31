// app/(auth)/sign-in/[[...index]]/page.tsx
"use client";

import ClerkErrorBoundary from "@/components/ClerkErrorBoundary";
import { SignIn } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import { Dumbbell, Trophy, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SignInContent() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect_url');
  return (
    <main
      role="main"
      className="min-h-dvh relative flex items-center justify-center p-4"
      aria-labelledby="signin-title"
    >
      {/* Lightweight background */}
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
            <h2
              id="signin-title"
              className="font-heading text-4xl font-bold leading-tight text-foreground"
            >
              Welcome back to your fitness journey
            </h2>
            <p className="font-body text-lg text-muted-foreground">
              Connect with gyms, track your progress, and hit your goals with
              RepSet.
            </p>
          </div>

          <ul className="space-y-6">
            <li className="flex items-start gap-4">
              <div className="rounded-lg bg-accent/10 p-2">
                <Users aria-hidden className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">
                  Connect with gyms
                </h3>
                <p className="text-sm text-muted-foreground">
                  Find and join fitness centers that match your goals.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-4">
              <div className="rounded-lg bg-accent/10 p-2">
                <Trophy aria-hidden className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">
                  Track progress
                </h3>
                <p className="text-sm text-muted-foreground">
                  Monitor your workouts and celebrate milestones.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-4">
              <div className="rounded-lg bg-accent/10 p-2">
                <Dumbbell aria-hidden className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">
                  Achieve goals
                </h3>
                <p className="text-sm text-muted-foreground">
                  Set targets and stay consistent with smart tools.
                </p>
              </div>
            </li>
          </ul>
        </section>

        {/* Right: Auth */}
        <AnimatePresence mode="wait">
          <motion.section
            key="signin-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="flex items-center justify-center"
          >
            <ClerkErrorBoundary>
              <SignIn
                fallbackRedirectUrl={redirectUrl || "/dashboard"}
                signUpUrl="/sign-up"
                forceRedirectUrl={redirectUrl || undefined}
              />
            </ClerkErrorBoundary>
          </motion.section>
        </AnimatePresence>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-dvh relative flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <SignInContent />
    </Suspense>
  );
}
