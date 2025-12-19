"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth, useUser } from "@clerk/nextjs";
import { CheckCircle, XCircle } from "lucide-react";
import { SmallLoader } from "@/components/ui/UnifiedLoader";

export default function ClerkStatus() {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { isLoaded: authLoaded } = useAuth();

  if (!userLoaded || !authLoaded) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SmallLoader size="xs" showText={false} duration={0} />
            Loading Clerk Status...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isSignedIn ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )}
          Clerk Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between">
          <span className="text-muted-foreground">User Loaded:</span>
          <span className={userLoaded ? "text-green-500" : "text-red-500"}>
            {userLoaded ? "✓" : "✗"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Auth Loaded:</span>
          <span className={authLoaded ? "text-green-500" : "text-red-500"}>
            {authLoaded ? "✓" : "✗"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Signed In:</span>
          <span className={isSignedIn ? "text-green-500" : "text-red-500"}>
            {isSignedIn ? "✓" : "✗"}
          </span>
        </div>
        {isSignedIn && user && (
          <>
            <div className="flex justify-between">
              <span className="text-muted-foreground">User ID:</span>
              <span className="text-xs font-mono">{user.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email:</span>
              <span className="text-xs">{user.primaryEmailAddress?.emailAddress}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
