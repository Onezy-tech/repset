/**
 * WhatsApp Settings Page
 * 
 * Main page for managing WhatsApp integration settings
 * Integrates all WhatsApp UI components
 * Requirements: 1.1, 1.4, 2.1, 3.1, 3.6, 5.1, 10.1, 10.2, 10.3, 11.1, 16.1
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BatchTemplateCreator } from '@/components/whatsapp/BatchTemplateCreator';
import { EventTriggerMapper } from '@/components/whatsapp/EventTriggerMapper';
import { OfficialWhatsAppCredentialForm } from '@/components/whatsapp/OfficialWhatsAppCredentialForm';
import { SetupGuide } from '@/components/whatsapp/SetupGuide';
import { TemplateBuilder } from '@/components/whatsapp/TemplateBuilder';
import { TemplateList } from '@/components/whatsapp/TemplateList';
import { WhatsAppAnalyticsDashboard } from '@/components/whatsapp/WhatsAppAnalyticsDashboard';
import { WhatsAppMethodToggle } from '@/components/whatsapp/WhatsAppMethodToggle';
import { api } from '@/trpc/provider';
import { Loader2 } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function WhatsAppSettingsPage() {
    const params = useParams();
    const gymId = params.gymId as string;

    // Get current WhatsApp method
    const { data: methodData, isLoading: methodLoading } = api.admin.officialWhatsapp.getMethod.useQuery();
    const currentMethod = methodData?.data?.method || 'UNOFFICIAL';
    const isOfficialConfigured = methodData?.data?.isOfficialConnected || false;

    if (methodLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">WhatsApp Settings</h1>
                <p className="text-muted-foreground">
                    Manage your WhatsApp integration and automated notifications
                </p>
            </div>

            {/* Method Selection */}
            <Card>
                <CardHeader>
                    <CardTitle>Integration Method</CardTitle>
                    <CardDescription>
                        Choose between unofficial (free) and official Meta WhatsApp Business API
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <WhatsAppMethodToggle />
                </CardContent>
            </Card>

            {/* Official WhatsApp Configuration */}
            {currentMethod === 'OFFICIAL' && (
                <Tabs defaultValue="setup" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="setup">Setup</TabsTrigger>
                        <TabsTrigger value="templates">Templates</TabsTrigger>
                        <TabsTrigger value="triggers">Event Triggers</TabsTrigger>
                        <TabsTrigger value="batch">Batch Create</TabsTrigger>
                        <TabsTrigger value="analytics">Analytics</TabsTrigger>
                    </TabsList>

                    {/* Setup Tab */}
                    <TabsContent value="setup" className="space-y-4">
                        {!isOfficialConfigured && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Setup Guide</CardTitle>
                                    <CardDescription>
                                        Follow these steps to set up Meta WhatsApp Business API
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <SetupGuide />
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle>API Credentials</CardTitle>
                                <CardDescription>
                                    Enter your Meta WhatsApp Business API credentials
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <OfficialWhatsAppCredentialForm />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Templates Tab */}
                    <TabsContent value="templates" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Create Template</CardTitle>
                                <CardDescription>
                                    Create a new WhatsApp message template
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <TemplateBuilder />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Your Templates</CardTitle>
                                <CardDescription>
                                    Manage your WhatsApp message templates
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <TemplateList />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Event Triggers Tab */}
                    <TabsContent value="triggers" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Event Triggers</CardTitle>
                                <CardDescription>
                                    Map gym events to WhatsApp templates for automated notifications
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <EventTriggerMapper gymId={gymId} />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Batch Create Tab */}
                    <TabsContent value="batch" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Batch Template Creation</CardTitle>
                                <CardDescription>
                                    Create multiple templates at once
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <BatchTemplateCreator />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Analytics Tab */}
                    <TabsContent value="analytics" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>WhatsApp Analytics</CardTitle>
                                <CardDescription>
                                    View message delivery statistics and performance metrics
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <WhatsAppAnalyticsDashboard gymId={gymId} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            )}

            {/* Unofficial WhatsApp Info */}
            {currentMethod === 'UNOFFICIAL' && (
                <Card>
                    <CardHeader>
                        <CardTitle>Unofficial WhatsApp</CardTitle>
                        <CardDescription>
                            You are currently using the free unofficial WhatsApp integration
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            The unofficial method uses your existing WhatsApp connection via QR code.
                            To access advanced features like template messages and higher rate limits,
                            switch to the Official method above.
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
