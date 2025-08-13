// app/(auth)/sign-in/[[...index]]/page.tsx
"use client";

import { SignIn } from "@clerk/nextjs";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Dumbbell, Users, Trophy } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function SignInPage() {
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
          <div className="h-full w-full bg-[radial-gradient(40rem_40rem_at_70%_-10%,theme(colors.primary/40%),transparent),radial-gradient(30rem_30rem_at_10%_110%,theme(colors.accent/30%),transparent)]" />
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
                    <h2 className="font-heading text-2xl font-bold text-foreground text-rose-500">
                      Sign in
                    </h2>
                    <p className="mt-2 font-body text-muted-foreground">
                      Welcome back! Access your account to continue.
                    </p>
                  </div>

                  {/* Clerk SignIn with tuned appearance */}
                  <div className="[&_.cl-card]:bg-transparent [&_.cl-card]:shadow-none [&_.cl-card]:border-none h-[90%]">
                    <SignIn
                      // Optional: control redirects
                      // afterSignInUrl="/dashboard"
                      // signUpUrl="/sign-up"
                      appearance={{
                        variables: {
                          colorPrimary: "hsl(var(--primary))",
                          colorText: "hsl(var(--foreground))",
                          colorBackground: "transparent",
                          colorInputBackground: "hsl(var(--input))",
                          colorInputText: "hsl(var(--foreground))",
                          borderRadius: "0.75rem",
                          fontFamily: "var(--font-sans)",
                        },
                        elements: {
                          formButtonPrimary:
                            "bg-primary hover:bg-primary/90 text-primary-foreground font-subheading font-medium h-10 rounded-lg",
                          card: "bg-transparent shadow-none",
                          headerTitle: "hidden",
                          headerSubtitle: "hidden",
                          socialButtonsBlockButton:
                            "bg-muted hover:bg-muted/80 border-border text-foreground font-body rounded-lg h-10",
                          socialButtonsBlockButtonText: "font-body",
                          formFieldInput:
                            "bg-input border-border text-foreground placeholder:text-muted-foreground font-body h-10 rounded-lg",
                          formFieldLabel:
                            "text-foreground font-subheading font-medium",
                          footerActionLink:
                            "text-primary hover:text-primary/80 focus:outline-none focus:ring-2 focus:ring-primary/40 rounded",
                          identityPreviewText: "text-foreground font-body",
                          formButtonReset:
                            "text-primary hover:text-primary/80 font-body",
                          dividerLine: "bg-border",
                          dividerText: "text-muted-foreground font-body",
                          formFieldErrorText: "text-destructive font-body",
                          alertClerkError: "text-destructive font-body",
                          formFieldSuccessText:
                            "text-emerald-600 dark:text-emerald-400 font-body",
                        },
                      }}
                    />
                  </div>

                  <nav className="mt-6 border-t border-border/50 pt-6 text-center">
                    <p className="font-body text-muted-foreground">
                      Don&apos;t have an account?{" "}
                      <Link
                        href="/sign-up"
                        className="font-subheading font-medium text-primary underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-primary/40 rounded"
                      >
                        Sign up
                      </Link>
                    </p>
                  </nav>
                </div>
              </CardContent>
            </Card>
          </motion.section>
        </AnimatePresence>
      </div>

      {/* Respect reduced motion */}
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
