/**
 * Template Builder Component
 * 
 * Interface for creating WhatsApp message templates
 * Requirements: 3.1, 3.2, 3.3, 3.7
 */

'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { AlertCircle, Loader2, Plus } from 'lucide-react';
import { useState } from 'react';

type TemplateCategory = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';

export function TemplateBuilder() {
    const [name, setName] = useState('');
    const [category, setCategory] = useState<TemplateCategory>('UTILITY');
    const [bodyText, setBodyText] = useState('');
    const [variables, setVariables] = useState<string[]>([]);

    const utils = api.useUtils();

    const createTemplateMutation = api.admin.whatsappTemplate.createTemplate.useMutation({
        onSuccess: () => {
            // Reset form
            setName('');
            setBodyText('');
            setVariables([]);
            void utils.admin.whatsappTemplate.listTemplates.invalidate();
        },
    });

    const insertVariable = () => {
        const nextVarNumber = variables.length + 1;
        const placeholder = `{{${nextVarNumber}}}`;
        setBodyText((prev) => prev + placeholder);
        setVariables((prev) => [...prev, nextVarNumber.toString()]);
    };

    const getPreview = () => {
        let preview = bodyText;
        variables.forEach((v, i) => {
            preview = preview.replace(`{{${v}}}`, `[Variable ${i + 1}]`);
        });
        return preview || 'Your message preview will appear here...';
    };

    const handleSubmit = async () => {
        await createTemplateMutation.mutateAsync({
            name,
            category,
            language: 'en',
            bodyText,
            variables,
        });
    };

    const isFormValid = name.length > 0 && bodyText.length > 0 && /^[a-z0-9_]+$/.test(name);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form */}
            <div className="space-y-6">
                <div>
                    <h3 className="text-lg font-medium">Create Template</h3>
                    <p className="text-sm text-muted-foreground">
                        Create a new WhatsApp message template for approval by Meta
                    </p>
                </div>

                <div className="space-y-4">
                    {/* Template Name */}
                    <div className="space-y-2">
                        <Label htmlFor="name">Template Name</Label>
                        <Input
                            id="name"
                            placeholder="payment_received"
                            value={name}
                            onChange={(e) => setName(e.target.value.toLowerCase())}
                        />
                        <p className="text-xs text-muted-foreground">
                            Lowercase letters, numbers, and underscores only
                        </p>
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select value={category} onValueChange={(v) => setCategory(v as TemplateCategory)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="UTILITY">Utility (Transactional)</SelectItem>
                                <SelectItem value="MARKETING">Marketing (Promotional)</SelectItem>
                                <SelectItem value="AUTHENTICATION">Authentication (OTP)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Body Text */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="bodyText">Message Body</Label>
                            <Button type="button" variant="outline" size="sm" onClick={insertVariable}>
                                <Plus className="h-4 w-4 mr-1" />
                                Insert Variable
                            </Button>
                        </div>
                        <Textarea
                            id="bodyText"
                            placeholder="Hello {{1}}, your payment of ₹{{2}} has been received..."
                            value={bodyText}
                            onChange={(e) => setBodyText(e.target.value)}
                            rows={6}
                        />
                        <p className="text-xs text-muted-foreground">
                            Use {'{{'}{'{'}1{'}}'}{'}'}, {'{{'}{'{'}2{'}}'}{'}'}, etc. for dynamic values
                        </p>
                    </div>

                    {/* Variables */}
                    {variables.length > 0 && (
                        <div className="space-y-2">
                            <Label>Variables</Label>
                            <div className="flex flex-wrap gap-2">
                                {variables.map((v, i) => (
                                    <Badge key={i} variant="secondary">
                                        {'{{'}{'{'}
                                        {v}
                                        {'}'}
                                        {'}'}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Error Display */}
                    {createTemplateMutation.error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{createTemplateMutation.error.message}</AlertDescription>
                        </Alert>
                    )}

                    {/* Success Message */}
                    {createTemplateMutation.isSuccess && (
                        <Alert>
                            <AlertDescription>
                                Template created successfully! It will be submitted to Meta for approval.
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Submit Button */}
                    <Button
                        onClick={handleSubmit}
                        disabled={!isFormValid || createTemplateMutation.isPending}
                        className="w-full"
                    >
                        {createTemplateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create Template
                    </Button>
                </div>
            </div>

            {/* Preview */}
            <div>
                <Card>
                    <CardHeader>
                        <CardTitle>Preview</CardTitle>
                        <CardDescription>How your message will look</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="whitespace-pre-wrap">{getPreview()}</p>
                        </div>
                        <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                            <p>
                                <strong>Category:</strong> {category}
                            </p>
                            <p>
                                <strong>Variables:</strong> {variables.length}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Alert className="mt-4">
                    <AlertDescription className="text-xs">
                        <strong>Note:</strong> Templates must be approved by Meta before use. This typically
                        takes a few hours to 24 hours.
                    </AlertDescription>
                </Alert>
            </div>
        </div>
    );
}
