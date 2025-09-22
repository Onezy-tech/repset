"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRazorpayCSPMonitoring } from "@/hooks/useRazorpayCSP";
import { razorpayCSPHandler } from "@/lib/csp/razorpay-csp-handler";
import { AlertCircle, CheckCircle, RefreshCw, Shield, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CSPTestingPanel() {
    const [isVisible, setIsVisible] = useState(false);
    const [testInProgress, setTestInProgress] = useState(false);
    const { testResults, isTestingCSP, runCSPTest, getRecommendations } = useRazorpayCSPMonitoring();

    // Only show in development
    if (process.env.NODE_ENV !== 'development') {
        return null;
    }

    const handleRunTest = async () => {
        setTestInProgress(true);
        try {
            const results = await runCSPTest();
            if (results?.passed) {
                toast.success('CSP test passed successfully!');
            } else {
                toast.error('CSP test failed. Check the results for details.');
            }
        } catch (error) {
            toast.error('Failed to run CSP test');
        } finally {
            setTestInProgress(false);
        }
    };

    const handleLoadScript = async () => {
        try {
            const success = await razorpayCSPHandler.loadRazorpayScript();
            if (success) {
                toast.success('Razorpay script loaded successfully');
            } else {
                toast.error('Failed to load Razorpay script');
            }
        } catch (error) {
            toast.error('Error loading Razorpay script');
        }
    };

    const recommendations = getRecommendations();
    const currentStatus = razorpayCSPHandler.getStatus();

    return (
        <div className="fixed bottom-4 right-4 z-50">
            <Button
                onClick={() => setIsVisible(!isVisible)}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                size="sm"
            >
                <Shield className="mr-2 h-4 w-4" />
                CSP Test Panel
            </Button>

            {isVisible && (
                <Card className="mt-2 w-96 max-h-96 overflow-y-auto">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-lg">CSP Testing Panel</CardTitle>
                                <CardDescription>Test Razorpay CSP configuration</CardDescription>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsVisible(false)}
                            >
                                ×
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Current Status */}
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Current Status</h4>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="flex items-center gap-1">
                                    {currentStatus.scriptLoaded ? (
                                        <CheckCircle className="h-3 w-3 text-green-500" />
                                    ) : (
                                        <XCircle className="h-3 w-3 text-red-500" />
                                    )}
                                    Script Loaded
                                </div>
                                <div className="flex items-center gap-1">
                                    {currentStatus.cspCompliant ? (
                                        <CheckCircle className="h-3 w-3 text-green-500" />
                                    ) : (
                                        <XCircle className="h-3 w-3 text-red-500" />
                                    )}
                                    CSP Compliant
                                </div>
                                <div className="flex items-center gap-1">
                                    {currentStatus.integrityVerified ? (
                                        <CheckCircle className="h-3 w-3 text-green-500" />
                                    ) : (
                                        <AlertCircle className="h-3 w-3 text-yellow-500" />
                                    )}
                                    Integrity Check
                                </div>
                                <div className="flex items-center gap-1">
                                    {currentStatus.fallbackUsed ? (
                                        <AlertCircle className="h-3 w-3 text-yellow-500" />
                                    ) : (
                                        <CheckCircle className="h-3 w-3 text-green-500" />
                                    )}
                                    {currentStatus.fallbackUsed ? 'Fallback Used' : 'Primary URL'}
                                </div>
                            </div>
                            {currentStatus.loadTime && (
                                <div className="text-xs text-muted-foreground">
                                    Load time: {currentStatus.loadTime}ms
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Actions</h4>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    onClick={handleRunTest}
                                    disabled={isTestingCSP || testInProgress}
                                    className="flex-1"
                                >
                                    {isTestingCSP || testInProgress ? (
                                        <>
                                            <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
                                            Testing...
                                        </>
                                    ) : (
                                        'Run CSP Test'
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleLoadScript}
                                    className="flex-1"
                                >
                                    Load Script
                                </Button>
                            </div>
                        </div>

                        {/* Test Results */}
                        {testResults && (
                            <div className="space-y-2">
                                <h4 className="font-medium text-sm flex items-center gap-2">
                                    Test Results
                                    <Badge variant={testResults.passed ? "default" : "destructive"}>
                                        {testResults.passed ? 'PASSED' : 'FAILED'}
                                    </Badge>
                                </h4>
                                <div className="space-y-1">
                                    {testResults.results.map((result: any, index: number) => (
                                        <div key={index} className="flex items-center gap-2 text-xs">
                                            {result.passed ? (
                                                <CheckCircle className="h-3 w-3 text-green-500" />
                                            ) : (
                                                <XCircle className="h-3 w-3 text-red-500" />
                                            )}
                                            <span className="font-medium">{result.test}:</span>
                                            <span className="text-muted-foreground">{result.message}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Errors */}
                        {currentStatus.errors.length > 0 && (
                            <div className="space-y-2">
                                <h4 className="font-medium text-sm text-red-600">Errors</h4>
                                <div className="space-y-1">
                                    {currentStatus.errors.slice(0, 3).map((error, index) => (
                                        <div key={index} className="text-xs text-red-600 bg-red-50 p-2 rounded">
                                            {error}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Warnings */}
                        {currentStatus.warnings.length > 0 && (
                            <div className="space-y-2">
                                <h4 className="font-medium text-sm text-yellow-600">Warnings</h4>
                                <div className="space-y-1">
                                    {currentStatus.warnings.slice(0, 2).map((warning, index) => (
                                        <div key={index} className="text-xs text-yellow-600 bg-yellow-50 p-2 rounded">
                                            {warning}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Quick Recommendations */}
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Quick Tips</h4>
                            <div className="text-xs text-muted-foreground space-y-1">
                                <div>• Check browser console for CSP violations</div>
                                <div>• Verify Razorpay domains in CSP policy</div>
                                <div>• Test payment flow with strict CSP</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}