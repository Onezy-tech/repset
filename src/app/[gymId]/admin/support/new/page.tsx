"use client";

import { useUser } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import SupportErrorBoundary from "@/components/support/SupportErrorBoundary";

// Loading component for the new admin ticket page
function NewAdminTicketSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-6">
        <div className="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
        <div className="h-8 bg-gray-200 rounded w-48 mb-2 animate-pulse"></div>
        <div className="h-4 bg-gray-200 rounded w-96 animate-pulse"></div>
      </div>
      
      <Card>
        <CardHeader>
          <div className="h-6 bg-gray-200 rounded w-48 mb-2 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-64 animate-pulse"></div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="h-4 bg-gray-200 rounded w-16 mb-2 animate-pulse"></div>
            <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div>
            <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
            <div className="h-32 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
        </CardContent>
      </Card>
    </div>
  );
}

// Main new admin ticket page content
function NewAdminTicketContent() {
  const { user, isLoaded } = useUser();
  const params = useParams();
  const gymId = params.gymId as string;

  if (!isLoaded) {
    return <NewAdminTicketSkeleton />;
  }

  if (!user) {
    redirect("/sign-in");
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement ticket creation logic
    console.log("Creating admin ticket...");
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      {/* Back Navigation */}
      <div className="mb-6">
        <Link 
          href={`/${gymId}/admin/support`}
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Admin Support
        </Link>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Admin Ticket</h1>
        <p className="text-gray-600">
          Describe your admin-related issue and our support team will help you resolve it.
        </p>
      </div>

      {/* Ticket Creation Form */}
      <Card>
        <CardHeader>
          <CardTitle>New Support Request</CardTitle>
          <CardDescription>
            Please provide details about your admin issue or question.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                name="subject"
                placeholder="Brief description of your issue"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Please provide detailed information about your admin issue..."
                rows={6}
                required
              />
            </div>
            
            <Button type="submit" size="lg" className="w-full bg-red-600 hover:bg-red-700">
              Create Admin Ticket
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewAdminTicketPage() {
  return (
    <SupportErrorBoundary>
      <Suspense fallback={<NewAdminTicketSkeleton />}>
        <NewAdminTicketContent />
      </Suspense>
    </SupportErrorBoundary>
  );
}