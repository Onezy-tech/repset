"use client";

import * as React from "react";
import { AlertTriangle, Mail, Phone, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { Suspense } from "react";

type SearchParams = { gymId?: string; gymName?: string };

function SuspendedContent({ searchParams }: { searchParams: SearchParams }) {
  const gymName = searchParams.gymName;
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
            <Shield className="w-8 h-8 text-orange-600" />
          </div>
          <CardTitle className="text-xl font-semibold text-gray-900">
            {gymName
              ? `${gymName} - Temporarily Suspended`
              : "Gym Temporarily Suspended"}
          </CardTitle>
          <CardDescription className="text-gray-600">
            This gym is currently suspended and not accessible
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-orange-800">
                <p className="font-medium mb-1">Why is this gym suspended?</p>
                <p>
                  The gym may be temporarily suspended due to policy violations,
                  payment issues, or administrative reasons. The gym
                  administrator has been notified and is working to resolve the
                  issue.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">What can you do?</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
                <span>Contact the gym directly for more information</span>
              </li>
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
                <span>Check back later as the suspension may be temporary</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 space-y-3">
            <Button asChild className="w-full">
              <Link href="/explore">Find Other Gyms</Link>
            </Button>

            <Button variant="outline" asChild className="w-full">
              <Link href="/">Back to Home</Link>
            </Button>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center mb-3">
              Questions about this suspension? Contact support
            </p>
            <div className="flex justify-center space-x-4">
              <a
                href="mailto:support@gymplatform.com"
                className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800"
              >
                <Mail className="w-3 h-3" />
                <span>Email</span>
              </a>
              <a
                href="tel:+1234567890"
                className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800"
              >
                <Phone className="w-3 h-3" />
                <span>Call</span>
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function GymSuspendedPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = React.use(searchParams);

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SuspendedContent searchParams={params} />
    </Suspense>
  );
}
