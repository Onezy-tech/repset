/**
 * Setup Guide Component
 * 
 * Step-by-step guide for setting up Meta WhatsApp Business API
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6
 */

'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, ExternalLink } from 'lucide-react';

export function SetupGuide() {
    const steps = [
        {
            title: '1. Create Meta Business Account',
            description: 'If you don\'t have one already',
            instructions: [
                'Go to business.facebook.com',
                'Click "Create Account"',
                'Follow the setup wizard',
            ],
        },
        {
            title: '2. Create Meta App',
            description: 'Create an app for WhatsApp Business',
            instructions: [
                'Go to developers.facebook.com',
                'Click "My Apps" → "Create App"',
                'Select "Business" as app type',
                'Add "WhatsApp" product to your app',
            ],
        },
        {
            title: '3. Set Up WhatsApp Business Account',
            description: 'Configure your WhatsApp Business Account',
            instructions: [
                'In your app, go to WhatsApp → Getting Started',
                'Create or select a WhatsApp Business Account',
                'Add a phone number',
                'Verify your phone number',
            ],
        },
        {
            title: '4. Create System User',
            description: 'Generate a permanent access token',
            instructions: [
                'Go to Meta Business Manager → System Users',
                'Click "Add" to create a new system user',
                'Assign the system user to your WhatsApp Business Account',
                'Generate a token with these permissions:',
            ],
            permissions: [
                'whatsapp_business_messaging',
                'whatsapp_business_management',
            ],
        },
        {
            title: '5. Get Your Credentials',
            description: 'Collect the required IDs',
            instructions: [
                'WABA ID: Found in WhatsApp Manager → Settings',
                'Phone ID: Found in WhatsApp Manager → Phone Numbers',
                'System User Token: Generated in step 4',
            ],
        },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold">WhatsApp Business API Setup Guide</h2>
                <p className="text-muted-foreground">
                    Follow these steps to set up your Official WhatsApp Business API integration
                </p>
            </div>

            <Alert>
                <AlertDescription>
                    <strong>Estimated Time:</strong> 15-20 minutes (first time setup)
                </AlertDescription>
            </Alert>

            <div className="space-y-4">
                {steps.map((step, index) => (
                    <Card key={index}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                    {index + 1}
                                </div>
                                {step.title}
                            </CardTitle>
                            <CardDescription>{step.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <ul className="space-y-2">
                                {step.instructions.map((instruction, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                                        <span>{instruction}</span>
                                    </li>
                                ))}
                            </ul>
                            {step.permissions && (
                                <div className="mt-4 p-3 bg-muted rounded-md">
                                    <p className="font-medium mb-2">Required Permissions:</p>
                                    <ul className="space-y-1">
                                        {step.permissions.map((permission, i) => (
                                            <li key={i} className="font-mono text-sm">
                                                • {permission}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="border-blue-200 bg-blue-50">
                <CardHeader>
                    <CardTitle>Need More Help?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    <p>Check out Meta's official documentation for detailed instructions:</p>
                    <Button variant="outline" asChild>
                        <a
                            href="https://developers.facebook.com/docs/whatsapp/business-management-api/get-started"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Meta WhatsApp Business API Documentation
                            <ExternalLink className="ml-2 h-4 w-4" />
                        </a>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
