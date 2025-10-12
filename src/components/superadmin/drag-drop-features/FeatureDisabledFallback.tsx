'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Info, Settings } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

export interface FeatureDisabledFallbackProps {
    className?: string;
}

export const FeatureDisabledFallback: React.FC<FeatureDisabledFallbackProps> = ({
    className = ''
}) => {
    return (
        <div className={`flex items-center justify-center min-h-[600px] p-6 ${className}`}>
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Settings className="w-5 h-5" />
                        Feature Not Available
                        <Badge variant="outline">Beta</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert>
                        <Info className="w-4 h-4" />
                        <AlertTitle>Drag & Drop Feature Management</AlertTitle>
                        <AlertDescription>
                            The enhanced drag-and-drop feature management interface is currently disabled.
                            This feature is in beta and can be enabled through system configuration.
                        </AlertDescription>
                    </Alert>

                    <div className="space-y-3">
                        <h4 className="font-semibold">What you can do:</h4>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                                Use the existing feature management interface
                            </li>
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                                Contact your system administrator to enable this feature
                            </li>
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                                Check back later for feature availability
                            </li>
                        </ul>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <Button asChild>
                            <Link href="/superadmin/features">
                                <ArrowRight className="w-4 h-4 mr-2" />
                                Go to Feature Management
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/superadmin">
                                Back to Dashboard
                            </Link>
                        </Button>
                    </div>

                    <div className="mt-6 p-4 bg-muted rounded-lg">
                        <h5 className="font-medium mb-2">For Administrators:</h5>
                        <p className="text-sm text-muted-foreground">
                            To enable this feature, set the environment variable{' '}
                            <code className="bg-background px-1 py-0.5 rounded text-xs">
                                NEXT_PUBLIC_ENABLE_DRAG_DROP_FEATURES=true
                            </code>{' '}
                            and restart the application.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default FeatureDisabledFallback;