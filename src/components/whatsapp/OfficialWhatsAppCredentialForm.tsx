/**
 * Official WhatsApp Credential Form Component
 * 
 * Form for inputting and testing Meta WhatsApp Business API credentials
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6
 */

'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { api } from '@/lib/api';
import { CheckCircle2, HelpCircle, Loader2, XCircle } from 'lucide-react';
import { useState } from 'react';

export function OfficialWhatsAppCredentialForm() {
    const [wabaId, setWabaId] = useState('');
    const [phoneId, setPhoneId] = useState('');
    const [systemToken, setSystemToken] = useState('');
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

    const utils = api.useUtils();

    // Mutations
    const setCredentialsMutation = api.admin.officialWhatsapp.setOfficialCredentials.useMutation({
        onSuccess: () => {
            void utils.admin.officialWhatsapp.getConnectionStatus.invalidate();
        },
    });

    const testConnectionMutation = api.admin.officialWhatsapp.testConnection.useMutation({
        onSuccess: (data: any) => {
            setTestResult({ success: true, message: data.message });
            void utils.admin.officialWhatsapp.getConnectionStatus.invalidate();
        },
        onError: (error: any) => {
            setTestResult({ success: false, message: error.message });
        },
    });

    const handleSaveCredentials = async () => {
        setTestResult(null);
        await setCredentialsMutation.mutateAsync({
            wabaId,
            phoneId,
            systemToken,
        });
    };

    const handleTestConnection = async () => {
        setTestResult(null);
        await testConnectionMutation.mutateAsync();
    };

    const isFormValid = wabaId.length === 15 && phoneId.length === 15 && systemToken.length > 0;

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium">Meta WhatsApp Business API Credentials</h3>
                <p className="text-sm text-muted-foreground">
                    Enter your credentials from Meta Business Manager
                </p>
            </div>

            <div className="space-y-4">
                {/* WABA ID */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="wabaId">WhatsApp Business Account ID (WABA ID)</Label>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger>
                                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">
                                        Find this in Meta Business Manager → WhatsApp Accounts → Your Account.
                                        It's a 15-digit number.
                                    </p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <Input
                        id="wabaId"
                        placeholder="123456789012345"
                        value={wabaId}
                        onChange={(e) => setWabaId(e.target.value)}
                        maxLength={15}
                    />
                    {wabaId && wabaId.length !== 15 && (
                        <p className="text-sm text-red-500">WABA ID must be exactly 15 digits</p>
                    )}
                </div>

                {/* Phone ID */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="phoneId">Phone Number ID</Label>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger>
                                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">
                                        Find this in Meta Business Manager → WhatsApp Accounts → Phone Numbers.
                                        It's a 15-digit number.
                                    </p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <Input
                        id="phoneId"
                        placeholder="987654321098765"
                        value={phoneId}
                        onChange={(e) => setPhoneId(e.target.value)}
                        maxLength={15}
                    />
                    {phoneId && phoneId.length !== 15 && (
                        <p className="text-sm text-red-500">Phone ID must be exactly 15 digits</p>
                    )}
                </div>

                {/* System User Token */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="systemToken">System User Token</Label>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger>
                                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">
                                        Generate this in Meta Business Manager → System Users → Generate New Token.
                                        Required permissions: whatsapp_business_messaging, whatsapp_business_management
                                    </p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <Input
                        id="systemToken"
                        type="password"
                        placeholder="EAAxxxxxxxxxxxxx"
                        value={systemToken}
                        onChange={(e) => setSystemToken(e.target.value)}
                    />
                </div>
            </div>

            {/* Error Display */}
            {setCredentialsMutation.error && (
                <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{setCredentialsMutation.error.message}</AlertDescription>
                </Alert>
            )}

            {/* Test Result Display */}
            {testResult && (
                <Alert variant={testResult.success ? 'default' : 'destructive'}>
                    {testResult.success ? (
                        <CheckCircle2 className="h-4 w-4" />
                    ) : (
                        <XCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
                <Button
                    onClick={handleSaveCredentials}
                    disabled={!isFormValid || setCredentialsMutation.isPending}
                >
                    {setCredentialsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Credentials
                </Button>

                <Button
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={testConnectionMutation.isPending}
                >
                    {testConnectionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Test Connection
                </Button>
            </div>

            <Alert>
                <AlertDescription className="text-sm">
                    <strong>Note:</strong> Your credentials will be encrypted and stored securely. The test
                    connection will send a "Hello World" message to verify your setup.
                </AlertDescription>
            </Alert>
        </div>
    );
}
