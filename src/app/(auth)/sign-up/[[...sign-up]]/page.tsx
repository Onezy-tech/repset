'use client';

import { SignUp } from '@clerk/nextjs';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { Dumbbell, Users, Trophy, Target } from 'lucide-react';

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-card flex items-center justify-center p-4 relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23B4322C' fill-opacity='0.1'%3E%3Ccircle cx='7' cy='7' r='2'/%3E%3Ccircle cx='27' cy='7' r='2'/%3E%3Ccircle cx='47' cy='7' r='2'/%3E%3Ccircle cx='7' cy='27' r='2'/%3E%3Ccircle cx='27' cy='27' r='2'/%3E%3Ccircle cx='47' cy='27' r='2'/%3E%3Ccircle cx='7' cy='47' r='2'/%3E%3Ccircle cx='27' cy='47' r='2'/%3E%3Ccircle cx='47' cy='47' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
      </div>

      <div className="w-full max-w-4xl grid lg:grid-cols-2 gap-8 relative z-10">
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

        {/* Right Side - Sign Up Form */}
        <div className="flex items-center justify-center">
          <Card className="w-full max-w-md border-border/50 bg-card/80 backdrop-blur-sm shadow-2xl">
            <CardContent className="p-0">
              {/* Mobile Logo */}
              <div className="lg:hidden flex items-center justify-center p-6 border-b border-border/50">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary rounded-lg">
                    <Dumbbell className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <h1 className="text-2xl font-heading font-bold text-foreground">RepSet</h1>
                </div>
              </div>

              {/* Sign Up Component */}
              <div className="p-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-heading font-bold text-foreground">Create Account</h2>
                  <p className="text-muted-foreground mt-2">
                    Sign up to start your fitness journey with RepSet.
                  </p>
                </div>

                {/* Custom styled Clerk SignUp component */}
                <div className="[&_.cl-card]:bg-transparent [&_.cl-card]:shadow-none [&_.cl-card]:border-none">
                  <SignUp 
                    appearance={{
                      elements: {
                        formButtonPrimary: 
                          "bg-primary hover:bg-primary/90 text-primary-foreground font-subheading font-medium",
                        card: "bg-transparent shadow-none",
                        headerTitle: "hidden",
                        headerSubtitle: "hidden",
                        socialButtonsBlockButton: 
                          "border-border bg-card hover:bg-muted text-foreground font-body",
                        socialButtonsBlockButtonText: "font-body",
                        formFieldInput: 
                          "bg-input border-border text-foreground placeholder:text-muted-foreground font-body",
                        formFieldLabel: "text-foreground font-subheading font-medium",
                        footerActionLink: "text-primary hover:text-primary/80",
                        identityPreviewText: "text-foreground font-body",
                        formButtonReset: "text-primary hover:text-primary/80 font-body",
                        dividerLine: "bg-border",
                        dividerText: "text-muted-foreground font-body",
                        formFieldErrorText: "text-destructive font-body",
                        alertClerkError: "text-destructive font-body",
                        formFieldSuccessText: "text-success font-body",
                        formFieldHintText: "text-muted-foreground font-body text-xs",
                        formResendCodeLink: "text-primary hover:text-primary/80 font-body",
                        otpCodeFieldInput: "bg-input border-border text-foreground font-body",
                        formFieldInputShowPasswordButton: "text-muted-foreground hover:text-foreground"
                      }
                    }}
                  />
                </div>

                {/* Sign In Link */}
                <div className="text-center mt-6 pt-6 border-t border-border/50">
                  <p className="text-muted-foreground font-body">
                    Already have an account?{' '}
                    <Link 
                      href="/sign-in" 
                      className="text-primary hover:text-primary/80 font-subheading font-medium"
                    >
                      Sign in here
                    </Link>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
