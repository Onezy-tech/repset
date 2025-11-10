"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InlineLoader } from "@/components/ui/UnifiedLoader";
import { api } from "@/trpc/provider";
import { SignedIn, SignedOut, useAuth } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Clock, LogOut, XCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";

type CheckInState = "idle" | "loading" | "success" | "error" | "duplicate" | "unauthenticated";

interface CheckInResult {
    success: boolean;
    userType: "member" | "staff";
    gymName: string;
    message: string;
    attendance?: any;
}

interface ErrorResult {
    message: string;
    isDuplicate?: boolean;
    lastCheckInTime?: string;
    attendanceId?: string;
    errorType?: "network" | "validation" | "authorization" | "server" | "unknown";
    retryable?: boolean;
}

function QRCheckInContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isSignedIn, isLoaded } = useAuth();

    const [state, setState] = useState<CheckInState>("idle");
    const [result, setResult] = useState<CheckInResult | null>(null);
    const [error, setError] = useState<ErrorResult | null>(null);
    const [retryCount, setRetryCount] = useState(0);
    const MAX_RETRIES = 3;
    const TIMEOUT_MS = 30000; // 30 seconds timeout

    // Extract QR code parameters from URL
    const code = searchParams.get("c");
    const signature = searchParams.get("s");
    const gymId = searchParams.get("g");

    // tRPC mutations
    const checkInMutation = api.qrAttendance.checkIn.useMutation();
    const checkOutMutation = api.qrAttendance.checkOut.useMutation();

    // Validate QR parameters
    const hasValidParams = code && signature && gymId;

    useEffect(() => {
        // Only attempt check-in if we have valid parameters and are in idle state
        if (hasValidParams && state === "idle") {
            handleCheckIn();
        }
    }, [hasValidParams, state]);

    // Store check-in URL in sessionStorage when unauthenticated
    useEffect(() => {
        if (state === "unauthenticated" && hasValidParams && typeof window !== 'undefined') {
            const currentUrl = window.location.href;
            sessionStorage.setItem('qr_checkin_redirect', currentUrl);
        }
    }, [state, hasValidParams]);

    // Check for stored redirect URL on mount (after sign-in)
    useEffect(() => {
        if (typeof window !== 'undefined' && isLoaded && isSignedIn) {
            const storedRedirect = sessionStorage.getItem('qr_checkin_redirect');
            if (storedRedirect && !hasValidParams) {
                // Clear the stored redirect
                sessionStorage.removeItem('qr_checkin_redirect');
                // Redirect to the stored check-in URL
                window.location.href = storedRedirect;
            }
        }
    }, [isLoaded, isSignedIn, hasValidParams]);

    // Auto-retry check-in when user signs in
    useEffect(() => {
        if (isLoaded && isSignedIn && state === "unauthenticated" && hasValidParams) {
            // Clear any stored redirect since we're already on the check-in page
            if (typeof window !== 'undefined') {
                sessionStorage.removeItem('qr_checkin_redirect');
            }
            setState("idle");
            // Small delay to ensure auth state is fully propagated
            setTimeout(() => {
                handleCheckIn();
            }, 500);
        }
    }, [isLoaded, isSignedIn, state, hasValidParams]);

    const handleCheckIn = async () => {
        if (!code || !signature || !gymId) {
            setState("error");
            setError({
                message: "Invalid QR code. Missing required parameters.",
                errorType: "validation",
                retryable: false
            });
            return;
        }

        setState("loading");
        setError(null);
        setResult(null);

        // Set up timeout
        const timeoutId = setTimeout(() => {
            if (state === "loading") {
                setState("error");
                setError({
                    message: "Request timed out. Please check your connection and try again.",
                    errorType: "network",
                    retryable: true
                });
            }
        }, TIMEOUT_MS);

        try {
            const response = await checkInMutation.mutateAsync({
                code,
                signature,
                gymId,
            });

            clearTimeout(timeoutId);
            setState("success");
            setResult(response);
            setRetryCount(0); // Reset retry count on success
        } catch (err: any) {
            clearTimeout(timeoutId);
            console.error("Check-in error:", err);

            const errorMessage = err?.message || "An unexpected error occurred";
            const errorCode = err?.data?.code;

            // Categorize and handle different error types
            if (errorCode === "CONFLICT" || errorMessage.includes("already checked in")) {
                // Duplicate check-in
                setState("duplicate");
                const timeMatch = errorMessage.match(/at (.+?)\./);
                const lastCheckInTime = timeMatch ? timeMatch[1] : undefined;

                setError({
                    message: errorMessage,
                    isDuplicate: true,
                    lastCheckInTime,
                    errorType: "validation",
                    retryable: false
                });
            } else if (errorCode === "UNAUTHORIZED" || errorMessage.toLowerCase().includes("unauthorized")) {
                // Authentication required
                setState("unauthenticated");
                setError({
                    message: "Please sign in to check in",
                    errorType: "authorization",
                    retryable: true
                });
            } else if (errorMessage.includes("QR code not found") || errorMessage.includes("invalid signature")) {
                // Invalid QR code
                setState("error");
                setError({
                    message: "This QR code is invalid or has been deactivated. Please contact gym staff.",
                    errorType: "validation",
                    retryable: false
                });
            } else if (errorMessage.includes("subscription") || errorMessage.includes("membership")) {
                // Subscription/membership issues
                setState("error");
                setError({
                    message: errorMessage,
                    errorType: "validation",
                    retryable: false
                });
            } else if (errorMessage.includes("network") || errorMessage.includes("fetch") || errorCode === "TIMEOUT") {
                // Network errors
                setState("error");
                setError({
                    message: "Network error. Please check your internet connection and try again.",
                    errorType: "network",
                    retryable: true
                });
            } else if (errorCode === "INTERNAL_SERVER_ERROR" || errorMessage.includes("server error")) {
                // Server errors
                setState("error");
                setError({
                    message: "Server error. Please try again in a moment.",
                    errorType: "server",
                    retryable: true
                });
            } else {
                // Unknown errors
                setState("error");
                setError({
                    message: errorMessage,
                    errorType: "unknown",
                    retryable: true
                });
            }
        }
    };

    const handleCheckOut = async () => {
        if (!result?.attendance?.id) {
            return;
        }

        try {
            await checkOutMutation.mutateAsync({
                attendanceId: result.attendance.id,
                userType: result.userType,
            });

            // Refresh the page to allow new check-in
            router.refresh();
            setState("idle");
            setResult(null);
            setError(null);
        } catch (err: any) {
            console.error("Check-out error:", err);
            const errorMessage = err?.message || "Failed to check out";

            setError({
                message: errorMessage,
                errorType: "unknown",
                retryable: true
            });
        }
    };

    const handleRetry = () => {
        if (retryCount < MAX_RETRIES) {
            setRetryCount(prev => prev + 1);
            setState("idle");
            setTimeout(() => {
                handleCheckIn();
            }, 300);
        } else {
            setError(prev => ({
                ...prev!,
                message: "Maximum retry attempts reached. Please try scanning the QR code again or contact gym staff.",
                retryable: false
            }));
        }
    };

    const handleSafeRedirect = (url: string) => {
        try {
            router.push(url);
        } catch (err) {
            console.error("Navigation error:", err);
            // Fallback to window.location if router fails
            window.location.href = url;
        }
    };

    // Render unauthenticated state
    if (state === "unauthenticated") {
        // Build the redirect URL with QR parameters preserved
        const currentUrl = typeof window !== 'undefined'
            ? window.location.href
            : `/qr/check-in?c=${code}&s=${signature}&g=${gymId}`;

        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center">
                                <AlertCircle className="w-8 h-8 text-yellow-500" />
                            </div>
                            <CardTitle className="text-2xl">Sign In Required</CardTitle>
                            <CardDescription>
                                Please sign in to check in at the gym
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <SignedOut>
                                <Button
                                    className="w-full"
                                    size="lg"
                                    onClick={() => {
                                        try {
                                            // Store the full check-in URL for post-login redirect
                                            sessionStorage.setItem('qr_checkin_redirect', currentUrl);
                                            // Redirect to sign-in with return URL
                                            window.location.href = `/sign-in?redirect_url=${encodeURIComponent(currentUrl)}`;
                                        } catch (err) {
                                            console.error("Sign-in redirect error:", err);
                                            // Fallback without redirect URL
                                            window.location.href = `/sign-in`;
                                        }
                                    }}
                                >
                                    Sign In to Check In
                                </Button>
                                <p className="text-xs text-center text-muted-foreground">
                                    You'll be redirected back to complete your check-in
                                </p>
                            </SignedOut>
                            <SignedIn>
                                <div className="text-center text-sm text-muted-foreground mb-2">
                                    Signed in! Redirecting to check-in...
                                </div>
                            </SignedIn>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        );
    }

    // Render loading state
    if (state === "loading") {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <Card className="max-w-md w-full">
                    <CardContent className="py-12">
                        <InlineLoader
                            size="lg"
                            showProgress={true}
                            showText={true}
                            customText="Processing check-in..."
                        />
                    </CardContent>
                </Card>
            </div>
        );
    }

    // Render success state
    if (state === "success" && result) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                                className="mx-auto mb-4 w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center"
                            >
                                <CheckCircle2 className="w-12 h-12 text-green-500" />
                            </motion.div>
                            <CardTitle className="text-2xl text-green-500">Check-In Successful!</CardTitle>
                            <CardDescription className="text-lg mt-2">
                                Welcome to {result.gymName}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert>
                                <CheckCircle2 className="h-4 w-4" />
                                <AlertTitle>
                                    {result.userType === "member" ? "Member Check-In" : "Staff Check-In"}
                                </AlertTitle>
                                <AlertDescription>
                                    {result.message}
                                </AlertDescription>
                            </Alert>

                            {result.userType === "staff" && (
                                <div className="text-sm text-gray-400 text-center">
                                    Your working hours are being tracked
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-4">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => handleSafeRedirect(`/${gymId}`)}
                                >
                                    Go to Dashboard
                                </Button>
                                <Button
                                    variant="ghost"
                                    className="w-full"
                                    onClick={() => handleSafeRedirect("/")}
                                >
                                    Back to Home
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        );
    }

    // Render duplicate check-in state
    if (state === "duplicate" && error?.isDuplicate) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center">
                                <Clock className="w-8 h-8 text-yellow-500" />
                            </div>
                            <CardTitle className="text-2xl">Already Checked In</CardTitle>
                            <CardDescription>
                                You have an active check-in session
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Duplicate Check-In Prevented</AlertTitle>
                                <AlertDescription>
                                    {error.message}
                                </AlertDescription>
                            </Alert>

                            {error.lastCheckInTime && (
                                <div className="text-sm text-gray-400 text-center">
                                    Last check-in: {error.lastCheckInTime}
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-4">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={handleCheckOut}
                                    disabled={checkOutMutation.isPending}
                                >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    {checkOutMutation.isPending ? "Checking out..." : "Check Out Now"}
                                </Button>
                                <Button
                                    variant="ghost"
                                    className="w-full"
                                    onClick={() => handleSafeRedirect("/")}
                                >
                                    Back to Home
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        );
    }

    // Render error state
    if (state === "error" && error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                                <XCircle className="w-8 h-8 text-red-500" />
                            </div>
                            <CardTitle className="text-2xl text-red-500">Check-In Failed</CardTitle>
                            <CardDescription>
                                Unable to process your check-in
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Error</AlertTitle>
                                <AlertDescription>
                                    {error.message}
                                </AlertDescription>
                            </Alert>

                            {/* Show retry information */}
                            {error.retryable && retryCount > 0 && retryCount < MAX_RETRIES && (
                                <div className="text-sm text-muted-foreground text-center">
                                    Retry attempt {retryCount} of {MAX_RETRIES}
                                </div>
                            )}

                            {/* Show error type hint */}
                            {error.errorType === "network" && (
                                <div className="text-xs text-muted-foreground text-center">
                                    💡 Tip: Make sure you have a stable internet connection
                                </div>
                            )}
                            {error.errorType === "validation" && !error.retryable && (
                                <div className="text-xs text-muted-foreground text-center">
                                    💡 Tip: Contact gym staff if this issue persists
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-4">
                                {error.retryable && (
                                    <Button
                                        variant="outline"
                                        className="w-full"
                                        onClick={handleRetry}
                                        disabled={checkInMutation.isPending || retryCount >= MAX_RETRIES}
                                    >
                                        {checkInMutation.isPending ? "Retrying..." : "Try Again"}
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    className="w-full"
                                    onClick={() => handleSafeRedirect("/")}
                                >
                                    Back to Home
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        );
    }

    // Render invalid QR code state (no valid parameters)
    if (!hasValidParams) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                                <XCircle className="w-8 h-8 text-red-500" />
                            </div>
                            <CardTitle className="text-2xl">Invalid QR Code</CardTitle>
                            <CardDescription>
                                This QR code is not valid
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Invalid Parameters</AlertTitle>
                                <AlertDescription>
                                    The QR code you scanned is missing required information. Please scan a valid gym QR code.
                                </AlertDescription>
                            </Alert>

                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => handleSafeRedirect("/")}
                            >
                                Back to Home
                            </Button>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        );
    }

    // Default fallback (should not reach here)
    return null;
}

// Error boundary component
class QRCheckInErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error?: Error }
> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("QR Check-in error boundary caught:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                    <Card className="max-w-md w-full">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                                <XCircle className="w-8 h-8 text-red-500" />
                            </div>
                            <CardTitle className="text-2xl text-red-500">Something Went Wrong</CardTitle>
                            <CardDescription>
                                An unexpected error occurred
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Application Error</AlertTitle>
                                <AlertDescription>
                                    {this.state.error?.message || "An unexpected error occurred. Please try again."}
                                </AlertDescription>
                            </Alert>
                            <div className="flex flex-col gap-2">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => window.location.reload()}
                                >
                                    Reload Page
                                </Button>
                                <Button
                                    variant="ghost"
                                    className="w-full"
                                    onClick={() => window.location.href = "/"}
                                >
                                    Back to Home
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            );
        }

        return this.props.children;
    }
}

export default function QRCheckInPage() {
    return (
        <QRCheckInErrorBoundary>
            <Suspense
                fallback={
                    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                        <Card className="max-w-md w-full">
                            <CardContent className="py-12">
                                <InlineLoader
                                    size="lg"
                                    showProgress={true}
                                    showText={true}
                                    customText="Loading..."
                                />
                            </CardContent>
                        </Card>
                    </div>
                }
            >
                <QRCheckInContent />
            </Suspense>
        </QRCheckInErrorBoundary>
    );
}
