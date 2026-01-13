/**
 * Batch Template Creator Component
 * 
 * Creates multiple WhatsApp templates at once
 * Requirements: 15.1, 15.3, 15.5
 */

'use client';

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
import { CheckCircle2, Loader2, Plus, Trash2, XCircle } from 'lucide-react';
import { useState } from 'react';

interface TemplateInput {
    id: string;
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    bodyText: string;
    language: string;
}

interface TemplateResult {
    name: string;
    success: boolean;
    templateId?: string;
    error?: string;
}

export function BatchTemplateCreator() {
    const [templates, setTemplates] = useState<TemplateInput[]>([
        {
            id: '1',
            name: '',
            category: 'UTILITY',
            bodyText: '',
            language: 'en',
        },
    ]);
    const [results, setResults] = useState<TemplateResult[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const batchCreateMutation = api.admin.whatsappTemplate.batchCreateTemplates.useMutation();

    const addTemplate = () => {
        const newId = (Math.max(...templates.map((t) => parseInt(t.id))) + 1).toString();
        setTemplates([
            ...templates,
            {
                id: newId,
                name: '',
                category: 'UTILITY',
                bodyText: '',
                language: 'en',
            },
        ]);
    };

    const removeTemplate = (id: string) => {
        if (templates.length > 1) {
            setTemplates(templates.filter((t) => t.id !== id));
        }
    };

    const updateTemplate = (id: string, field: keyof TemplateInput, value: string) => {
        setTemplates(
            templates.map((t) =>
                t.id === id ? { ...t, [field]: value } : t
            )
        );
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setResults([]);

        try {
            const templatesData = templates.map((t) => ({
                name: t.name,
                category: t.category,
                bodyText: t.bodyText,
                language: t.language,
            }));

            const response = await batchCreateMutation.mutateAsync({
                templates: templatesData,
            });

            setResults(response.data.results);
        } catch (error) {
            console.error('Batch creation failed:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isValid = templates.every((t) => t.name && t.bodyText);
    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.filter((r) => !r.success).length;

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Batch Template Creation</CardTitle>
                    <CardDescription>
                        Create multiple WhatsApp templates at once. Each template will be submitted to Meta for approval.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {templates.map((template, index) => (
                        <Card key={template.id} className="border-2">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base">Template {index + 1}</CardTitle>
                                    {templates.length > 1 && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => removeTemplate(template.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor={`name-${template.id}`}>Template Name</Label>
                                        <Input
                                            id={`name-${template.id}`}
                                            value={template.name}
                                            onChange={(e) => updateTemplate(template.id, 'name', e.target.value)}
                                            placeholder="e.g., payment_received"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`category-${template.id}`}>Category</Label>
                                        <Select
                                            value={template.category}
                                            onValueChange={(value) =>
                                                updateTemplate(template.id, 'category', value)
                                            }
                                        >
                                            <SelectTrigger id={`category-${template.id}`}>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="UTILITY">Utility</SelectItem>
                                                <SelectItem value="MARKETING">Marketing</SelectItem>
                                                <SelectItem value="AUTHENTICATION">Authentication</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor={`body-${template.id}`}>Message Body</Label>
                                    <Textarea
                                        id={`body-${template.id}`}
                                        value={template.bodyText}
                                        onChange={(e) => updateTemplate(template.id, 'bodyText', e.target.value)}
                                        placeholder="Hello {{1}}, your payment of ₹{{2}} has been received."
                                        rows={3}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Use {`{{1}}, {{2}}, etc.`} for variables
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Button onClick={addTemplate} variant="outline" className="w-full">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Another Template
                    </Button>
                </CardContent>
            </Card>

            {results.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Submission Results</CardTitle>
                        <CardDescription>
                            {successCount} successful, {failureCount} failed
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {results.map((result, index) => (
                                <div
                                    key={result.templateId || `result-${index}`}
                                    className="flex items-center justify-between p-3 border rounded-lg"
                                >
                                    <div className="flex items-center gap-3">
                                        {result.success ? (
                                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                                        ) : (
                                            <XCircle className="h-5 w-5 text-red-600" />
                                        )}
                                        <span className="font-medium">{result.name}</span>
                                    </div>
                                    <div>
                                        {result.success ? (
                                            <Badge variant="default">Submitted</Badge>
                                        ) : (
                                            <Badge variant="destructive">Failed</Badge>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {failureCount > 0 && (
                            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800 font-medium">Errors:</p>
                                <ul className="mt-2 space-y-1">
                                    {results
                                        .filter((r) => !r.success)
                                        .map((r, index) => (
                                            <li key={`error-${index}`} className="text-sm text-red-700">
                                                {r.name}: {r.error}
                                            </li>
                                        ))}
                                </ul>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <div className="flex justify-end gap-3">
                <Button
                    onClick={() => {
                        setTemplates([
                            {
                                id: '1',
                                name: '',
                                category: 'UTILITY',
                                bodyText: '',
                                language: 'en',
                            },
                        ]);
                        setResults([]);
                    }}
                    variant="outline"
                    disabled={isSubmitting}
                >
                    Reset
                </Button>
                <Button onClick={handleSubmit} disabled={!isValid || isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                        </>
                    ) : (
                        `Submit ${templates.length} Template${templates.length > 1 ? 's' : ''}`
                    )}
                </Button>
            </div>
        </div>
    );
}
