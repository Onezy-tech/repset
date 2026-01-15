'use client';

import ClerkErrorBoundary from '@/components/ClerkErrorBoundary';
import { SignUp } from '@clerk/nextjs';
import { Dumbbell, Target, Trophy, Users } from 'lucide-react';

export default function SignUpPage() {
  return (
    <div className="min-h-dvh bg-gradient-to-br from-background via-background to-card flex items-center justify-center px-3 py-4 sm:px-4 sm:py-8 md:p-6 lg:p-8 relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23B4322C' fill-opacity='0.1'%3E%3Ccircle cx='7' cy='7' r='2'/%3E%3Ccircle cx='27' cy='7' r='2'/%3E%3Ccircle cx='47' cy='7' r='2'/%3E%3Ccircle cx='7' cy='27' r='2'/%3E%3Ccircle cx='27' cy='27' r='2'/%3E%3Ccircle cx='47' cy='27' r='2'/%3E%3Ccircle cx='7' cy='47' r='2'/%3E%3Ccircle cx='27' cy='47' r='2'/%3E%3Ccircle cx='47' cy='47' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
      </div>

      <div className="w-full max-w-[90rem] grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 xl:gap-12 relative z-10">
        {/* Left Side - Branding */}
        <div className="hidden lg:flex flex-col justify-center space-y-6 xl:space-y-8 p-6 xl:p-8">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary rounded-lg">
              <Dumbbell className="h-7 w-7 xl:h-8 xl:w-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl xl:text-3xl font-heading font-bold text-foreground">RepSet</h1>
          </div>

          {/* Welcome Text */}
          <div className="space-y-3 xl:space-y-4">
            <h2 className="text-3xl xl:text-4xl font-heading font-bold text-foreground leading-tight">
              Start Your Fitness Journey Today
            </h2>
            <p className="text-base xl:text-lg text-muted-foreground font-body">
              Join RepSet and discover a new way to achieve your fitness goals with the right gym community.
            </p>
          </div>

          {/* Benefits */}
          <div className="space-y-4 xl:space-y-6">
            <div className="flex items-start space-x-3 xl:space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Target className="h-5 w-5 xl:h-6 xl:w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground text-sm xl:text-base">Personalized Experience</h3>
                <p className="text-muted-foreground text-xs xl:text-sm">
                  Get matched with gyms and programs that fit your fitness level and goals.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 xl:space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Users className="h-5 w-5 xl:h-6 xl:w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground text-sm xl:text-base">Community Support</h3>
                <p className="text-muted-foreground text-xs xl:text-sm">
                  Connect with like-minded fitness enthusiasts and professional trainers.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 xl:space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Trophy className="h-5 w-5 xl:h-6 xl:w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground text-sm xl:text-base">Track Your Success</h3>
                <p className="text-muted-foreground text-xs xl:text-sm">
                  Monitor your progress and celebrate milestones on your fitness journey.
                </p>
              </div>
            </div>
          </div>

          {/* Call to Action */}
          <div className="p-5 xl:p-6 bg-primary/10 rounded-lg border border-primary/20">
            <p className="text-foreground font-subheading font-medium text-sm xl:text-base">
              Ready to transform your fitness routine?
            </p>
            <p className="text-muted-foreground text-xs xl:text-sm mt-1">
              Join thousands of others who've already started their journey with RepSet.
            </p>
          </div>
        </div>

        {/* Right Side - Sign Up Form with mobile brand header */}
        <div className="flex flex-col items-center justify-center space-y-4 sm:space-y-6 w-full max-w-md mx-auto lg:max-w-none">
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-primary rounded-lg">
              <Dumbbell className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-primary-foreground" />
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-heading font-bold text-foreground">RepSet</h1>
          </div>

          {/* Clerk SignUp with responsive styling */}
          <div className="w-full flex items-center justify-center">
            <ClerkErrorBoundary>
              <SignUp
                appearance={{
                  elements: {
                    rootBox: "w-full max-w-md mx-auto",
                    card: "w-full shadow-xl border-0",
                    formButtonPrimary: "text-sm sm:text-base",
                    formFieldInput: "text-sm sm:text-base",
                    socialButtonsBlockButton: "text-sm sm:text-base",
                    headerTitle: "text-xl sm:text-2xl",
                    headerSubtitle: "text-sm sm:text-base",
                  }
                }}
                fallbackRedirectUrl="/dashboard"
                signInUrl="/sign-in"
              />
            </ClerkErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}
