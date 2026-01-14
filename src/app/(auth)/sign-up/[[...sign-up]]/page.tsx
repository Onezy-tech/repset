'use client';

import ClerkErrorBoundary from '@/components/ClerkErrorBoundary';
import { SignUp } from '@clerk/nextjs';
import { Dumbbell, Target, Trophy, Users } from 'lucide-react';

export default function SignUpPage() {
  return (
    <div className="min-h-dvh bg-gradient-to-br from-background via-background to-card flex items-center justify-center px-4 py-8 sm:p-4 relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23B4322C' fill-opacity='0.1'%3E%3Ccircle cx='7' cy='7' r='2'/%3E%3Ccircle cx='27' cy='7' r='2'/%3E%3Ccircle cx='47' cy='7' r='2'/%3E%3Ccircle cx='7' cy='27' r='2'/%3E%3Ccircle cx='27' cy='27' r='2'/%3E%3Ccircle cx='47' cy='27' r='2'/%3E%3Ccircle cx='7' cy='47' r='2'/%3E%3Ccircle cx='27' cy='47' r='2'/%3E%3Ccircle cx='47' cy='47' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
      </div>

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-6 lg:gap-8 relative z-10">
        {/* Left Side - Branding */}
        <div className="hidden lg:flex flex-col justify-center space-y-8 p-8">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary rounded-lg">
              <Dumbbell className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-foreground">RepSet</h1>
          </div>

          {/* Welcome Text */}
          <div className="space-y-4">
            <h2 className="text-4xl font-heading font-bold text-foreground leading-tight">
              Start Your Fitness Journey Today
            </h2>
            <p className="text-lg text-muted-foreground font-body">
              Join RepSet and discover a new way to achieve your fitness goals with the right gym community.
            </p>
          </div>

          {/* Benefits */}
          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Target className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">Personalized Experience</h3>
                <p className="text-muted-foreground text-sm">
                  Get matched with gyms and programs that fit your fitness level and goals.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">Community Support</h3>
                <p className="text-muted-foreground text-sm">
                  Connect with like-minded fitness enthusiasts and professional trainers.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Trophy className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="font-subheading font-semibold text-foreground">Track Your Success</h3>
                <p className="text-muted-foreground text-sm">
                  Monitor your progress and celebrate milestones on your fitness journey.
                </p>
              </div>
            </div>
          </div>

          {/* Call to Action */}
          <div className="p-6 bg-primary/10 rounded-lg border border-primary/20">
            <p className="text-foreground font-subheading font-medium">
              Ready to transform your fitness routine?
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Join thousands of others who've already started their journey with RepSet.
            </p>
          </div>
        </div>

        {/* Right Side - Sign Up Form with mobile brand header */}
        <div className="flex flex-col items-center justify-center space-y-6 w-full">
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center space-x-3">
            <div className="p-2 bg-primary rounded-lg">
              <Dumbbell className="h-6 w-6 sm:h-8 sm:w-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-foreground">RepSet</h1>
          </div>

          {/* Clerk SignUp with default styling */}
          <div className="w-full flex items-center justify-center">
            <ClerkErrorBoundary>
              <SignUp
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    card: "w-full shadow-xl",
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
