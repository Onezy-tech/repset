/**
 * Event Trigger Mapper Component
 * 
 * Maps gym events to WhatsApp templates with variable configuration
 * Requirements: 5.1, 5.2, 5.3, 5.6
 */

'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/api';
import { AlertCircle, Loader2, Save } from 'lucide-react';
import { useState } from 'react';

const EVENT_TYPES = [
    { value: 'MEMBERSHIP_EXPIRY', label: 'Membership Expiry', fields: ['memberName', 'gymName'] },
    { value: 'PAYMENT_RECEIVED', label: 'Payment Received', fields: ['memberName', 'amount', 'paymentDate', 'gymName'] },
    { value: 'SUBSCRIPTION_RENEWAL', label: 'Subscription Renewal', fields: ['memberName', 'planName', 'renewalDate'] },
    { value: 'MEMBER_INVITATION', label: 'Member Invitation', fields: ['inviteeName', 'gymName'] },
    { value: 'STAFF_INVITATION', label: 'Staff Invitation', fields: ['inviteeName', 'gymName'] },
];

interface EventTriggerMapperProps {
    gymId: string;
}

export function EventTriggerMapper({ gymId }: EventTriggerMapperProps) {
    const [selectedEvent, setSelectedEvent] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState('');
    const [variableMapping, setVariableMapping] = useState<Record<string, string>>({});
    const [enabled, setEnabled] = useState(true);

    const utils = api.useUtils();

    // Queries
    const { data: templatesData } = api.admin.eventTrigger.getAvailableTemplates.useQuery();
    const { data: triggersData } = api.admin.eventTrigger.listEventTriggers.useQuery({ gymId });

    // Mutations
    const setTriggerMutation = api.admin.eventTrigger.setEventTrigger.useMutation({
        onSuccess: () => {
            void utils.admin.eventTrigger.listEventTriggers.invalidate();
            // Reset form
            setSelectedEvent('');
            setSelectedTemplate('');
            setVariableMapping({});
        },
    });

    const templates = templatesData?.data?.templates || [];
    const triggers = triggersData?.data?.triggers || [];

    const selectedTemplateData = templates.find((t: any) => t.id === selectedTemplate);
    const templateVariables = (selectedTemplateData?.variables as string[]) || [];

    const selectedEventData = EVENT_TYPES.find((e) => e.value === selectedEvent);
    const availableFields = selectedEventData?.fields || [];

    const handleSave = async () => {
        if (!selectedEvent || !selectedTemplate) return;

        await setTriggerMutation.mutateAsync({
            gymId,
            eventType: selectedEvent as any,
            templateId: selectedTemplate,
            variableMapping,
            enabled,
        });
    };

    const isFormValid =
        selectedEvent &&
        selectedTemplate &&
        templateVariables.every((v) => variableMapping[v] && variableMapping[v]?.length > 0);

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium">Event Trigger Configuration</h3>
                <p className="text-sm text-muted-foreground">
                    Map gym events to WhatsApp templates for automated notifications
                </p>
            </div>

            {/* Configuration Form */}
            <Card>
                <CardHeader>
                    <CardTitle>Create New Trigger</CardTitle>
                    <CardDescription>Select an event and template, then map variables</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Event Selection */}
                    <div className="space-y-2">
                        <Label>Event Type</Label>
                        <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select event type" />
                            </SelectTrigger>
                            <SelectContent>
                                {EVENT_TYPES.map((event) => (
                                    <SelectItem key={event.value} value={event.value}>
                                        {event.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Template Selection */}
                    <div className="space-y-2">
                        <Label>Template (Approved Only)</Label>
                        <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select template" />
                            </SelectTrigger>
                            <SelectContent>
                                {templates.map((template: any) => (
                                    <SelectItem key={template.id} value={template.id}>
                                        {template.name} ({template.category})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Variable Mapping */}
                    {selectedTemplate && templateVariables.length > 0 && (
                        <div className="space-y-4">
                            <Label>Variable Mapping</Label>
                            <div className="space-y-3 p-4 border rounded-lg">
                                {templateVariables.map((variable) => (
                                    <div key={variable} className="grid grid-cols-3 gap-4 items-center">
                                        <div className="font-mono text-sm">
                                            {'{{'}{'{'}
                                            {variable}
                                            {'}'}
                                            {'}'}
                                        </div>
                                        <div className="text-sm text-muted-foreground">maps to</div>
                                        <Select
                                            value={variableMapping[variable] || ''}
                                            onValueChange={(value) =>
                                                setVariableMapping((prev) => ({ ...prev, [variable]: value }))
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select field" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {availableFields.map((field) => (
                                                    <SelectItem key={field} value={field}>
                                                        {field}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Enable/Disable */}
                    <div className="flex items-center space-x-2">
                        <Switch id="enabled" checked={enabled} onCheckedChange={setEnabled} />
                        <Label htmlFor="enabled">Enable this trigger</Label>
                    </div>

                    {/* Error Display */}
                    {setTriggerMutation.error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{setTriggerMutation.error.message}</AlertDescription>
                        </Alert>
                    )}

                    {/* Save Button */}
                    <Button
                        onClick={handleSave}
                        disabled={!isFormValid || setTriggerMutation.isPending}
                        className="w-full"
                    >
                        {setTriggerMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Save className="mr-2 h-4 w-4" />
                        Save Trigger
                    </Button>
                </CardContent>
            </Card>

            {/* Existing Triggers */}
            <div className="space-y-4">
                <h4 className="font-medium">Configured Triggers</h4>
                {triggers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No triggers configured yet</p>
                ) : (
                    <div className="space-y-2">
                        {triggers.map((trigger: any) => (
                            <Card key={trigger.id}>
                                <CardContent className="pt-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-medium">{trigger.eventType.replace(/_/g, ' ')}</div>
                                            <div className="text-sm text-muted-foreground">
                                                Template: {trigger.templateName}
                                            </div>
                                        </div>
                                        <Badge variant={trigger.enabled ? 'default' : 'secondary'}>
                                            {trigger.enabled ? 'Enabled' : 'Disabled'}
                                        </Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
