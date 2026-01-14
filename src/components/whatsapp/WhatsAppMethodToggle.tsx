/**
 * WhatsApp Method Toggle Component
 * 
 * Allows gym administrators to switch between UNOFFICIAL and OFFICIAL WhatsApp methods
 * Requirements: 1.1, 1.4, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6
 */

'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { api } from '@/lib/api';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';

type WhatsAppMethod = 'UNOFFICIAL' | 'OFFICIAL';

export function WhatsAppMethodToggle() {
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState<WhatsAppMethod | null>(null);

    // Queries
    const { data: methodData, isLoading } = api.admin.officialWhatsapp.getMethod.useQuery();
    const { data: statusData } = api.admin.officialWhatsapp.getConnectionStatus.useQuery();

    // Mutations
    const setMethodMutation = api.admin.officialWhatsapp.setMethod.useMutation({
        onSuccess: () => {
            setShowConfirmDialog(false);
            setSelectedMethod(null);
        },
    });

    const currentMethod = methodData?.data?.method || 'UNOFFICIAL';
    const isOfficialConnected = statusData?.data?.isConnected || false;

    const handleMethodChange = (method: WhatsAppMethod) => {
        if (method !== currentMethod) {
            setSelectedMethod(method);
            setShowConfirmDialog(true);
        }
    };

    const confirmMethodChange = async () => {
        if (selectedMethod) {
            await setMethodMutation.mutateAsync({ method: selectedMethod });
        }
    };

    const getConnectionStatus = (method: WhatsAppMethod) => {
        if (method === 'UNOFFICIAL') {
            return (
                <Badge variant="outline" className="ml-2">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Active
                </Badge>
            );
        }

        if (method === 'OFFICIAL') {
            if (isOfficialConnected) {
                return (
                    <Badge variant="default" className="ml-2">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Connected
                    </Badge>
                );
            }
            return (
                <Badge variant="secondary" className="ml-2">
                    <XCircle className="w-3 h-3 mr-1" />
                    Not Configured
                </Badge>
            );
        }

        return null;
    };

    if (isLoading) {
        return <div>Loading...</div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium">WhatsApp Integration Method</h3>
                <p className="text-sm text-muted-foreground">
                    Choose between unofficial (free) and official (Meta verified) WhatsApp integration
                </p>
            </div>

            <RadioGroup value={currentMethod} onValueChange={handleMethodChange}>
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                    <RadioGroupItem value="UNOFFICIAL" id="unofficial" />
                    <Label htmlFor="unofficial" className="flex-1 cursor-pointer">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-medium">Unofficial WhatsApp (Free)</div>
                                <div className="text-sm text-muted-foreground">
                                    Uses BaaS integration - Quick setup, no verification required
                                </div>
                            </div>
                            {getConnectionStatus('UNOFFICIAL')}
                        </div>
                    </Label>
                </div>

                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                    <RadioGroupItem value="OFFICIAL" id="official" />
                    <Label htmlFor="official" className="flex-1 cursor-pointer">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-medium">Official WhatsApp Business API</div>
                                <div className="text-sm text-muted-foreground">
                                    Meta verified - Higher limits, better reliability, template messages
                                </div>
                            </div>
                            {getConnectionStatus('OFFICIAL')}
                        </div>
                    </Label>
                </div>
            </RadioGroup>

            {currentMethod === 'OFFICIAL' && !isOfficialConnected && (
                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        Official WhatsApp is not configured. Please set up your Meta WhatsApp Business API
                        credentials below to start using this method.
                    </AlertDescription>
                </Alert>
            )}

            {/* Confirmation Dialog */}
            <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Switch WhatsApp Method?</DialogTitle>
                        <DialogDescription>
                            You are about to switch from {currentMethod} to {selectedMethod} WhatsApp method.
                            {selectedMethod === 'OFFICIAL' && !isOfficialConnected && (
                                <span className="block mt-2 text-yellow-600">
                                    Note: You will need to configure your Meta WhatsApp Business API credentials
                                    after switching.
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={confirmMethodChange} disabled={setMethodMutation.isPending}>
                            {setMethodMutation.isPending ? 'Switching...' : 'Confirm Switch'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
