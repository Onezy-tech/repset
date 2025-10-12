"use client"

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
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Info, Loader2, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

// Form validation schema
const featureEditSchema = z.object({
    code: z.string()
        .min(1, 'Code is required')
        .max(100, 'Code must be 100 characters or less')
        .regex(/^[A-Z][A-Z0-9_]*$/, 'Code must be uppercase with underscores'),
    name: z.string()
        .min(1, 'Name is required')
        .max(200, 'Name must be 200 characters or less'),
    description: z.string().optional(),
    category: z.string()
        .min(1, 'Category is required')
        .max(100, 'Category must be 100 characters or less'),
    isCore: z.boolean(),
    requiredPlanTier: z.number()
        .int()
        .min(1, 'Tier must be at least 1')
        .max(10, 'Tier must be 10 or less'),
    metadata: z.string().optional(), // JSON string for editing
});

type FeatureEditFormData = z.infer<typeof featureEditSchema>;

export interface FeatureEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    feature: FeatureDefinition | null;
    onSave: (featureId: string, updates: Partial<FeatureDefinition>) => Promise<void>;
    isLoading?: boolean;
    availablePlans?: PlatformPlan[];
    impactAnalysis?: {
        affectedPlans: PlatformPlan[];
        tierConflicts: Array<{
            planId: string;
            planName: string;
            planTier: number;
            conflict: string;
        }>;
        warnings: string[];
    };
}

// Available categories for features
const FEATURE_CATEGORIES = [
    'core',
    'analytics',
    'staff',
    'communication',
    'advanced',
    'support',
] as const;

export function FeatureEditModal({
    isOpen,
    onClose,
    feature,
    onSave,
    isLoading = false,
    availablePlans = [],
    impactAnalysis,
}: FeatureEditModalProps) {
    const [showImpactAnalysis, setShowImpactAnalysis] = useState(false);
    const [metadataError, setMetadataError] = useState<string | null>(null);

    const form = useForm<FeatureEditFormData>({
        resolver: zodResolver(featureEditSchema),
        defaultValues: {
            code: '',
            name: '',
            description: '',
            category: 'core',
            isCore: false,
            requiredPlanTier: 1,
            metadata: '',
        },
    });

    // Reset form when feature changes
    useEffect(() => {
        if (feature) {
            form.reset({
                code: feature.code,
                name: feature.name,
                description: feature.description || '',
                category: feature.category,
                isCore: feature.isCore,
                requiredPlanTier: feature.requiredPlanTier,
                metadata: feature.metadata ? JSON.stringify(feature.metadata, null, 2) : '',
            });
            setMetadataError(null);
            setShowImpactAnalysis(false);
        }
    }, [feature, form]);

    // Validate metadata JSON
    const validateMetadata = (value: string) => {
        if (!value.trim()) {
            setMetadataError(null);
            return true;
        }

        try {
            JSON.parse(value);
            setMetadataError(null);
            return true;
        } catch (error) {
            setMetadataError('Invalid JSON format');
            return false;
        }
    };

    const handleSave = async (data: FeatureEditFormData) => {
        if (!feature) return;

        // Validate metadata if provided
        if (data.metadata && !validateMetadata(data.metadata)) {
            return;
        }

        try {
            const updates: Partial<FeatureDefinition> = {
                code: data.code,
                name: data.name,
                description: data.description || undefined,
                category: data.category,
                isCore: data.isCore,
                requiredPlanTier: data.requiredPlanTier,
                metadata: data.metadata ? JSON.parse(data.metadata) : undefined,
            };

            await onSave(feature.id, updates);
            onClose();
        } catch (error) {
            console.error('Failed to save feature:', error);
        }
    };

    const handleClose = () => {
        form.reset();
        setMetadataError(null);
        setShowImpactAnalysis(false);
        onClose();
    };

    // Watch for tier changes to show impact analysis
    const watchedTier = form.watch('requiredPlanTier');
    useEffect(() => {
        if (feature && watchedTier !== feature.requiredPlanTier) {
            setShowImpactAnalysis(true);
        } else {
            setShowImpactAnalysis(false);
        }
    }, [watchedTier, feature]);

    if (!feature) return null;

    const hasChanges = form.formState.isDirty;
    const hasErrors = Object.keys(form.formState.errors).length > 0 || !!metadataError;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        Edit Feature
                        {feature.isCore && (
                            <Badge variant="secondary" className="text-xs">
                                Core Feature
                            </Badge>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        Modify feature properties and requirements. Changes will affect all plans using this feature.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
                        {/* Basic Information */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-muted-foreground">Basic Information</h3>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="code"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Feature Code</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="FEATURE_CODE"
                                                    className="font-mono"
                                                    disabled={feature.isCore}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                Unique identifier (uppercase with underscores)
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Feature Name</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="Feature Name" />
                                            </FormControl>
                                            <FormDescription>
                                                Display name for the feature
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Description</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                {...field}
                                                placeholder="Feature description..."
                                                rows={3}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Optional description of the feature
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* Configuration */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-muted-foreground">Configuration</h3>

                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="category"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Category</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select category" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {FEATURE_CATEGORIES.map((category) => (
                                                        <SelectItem key={category} value={category}>
                                                            <span className="capitalize">{category}</span>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="requiredPlanTier"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Required Tier</FormLabel>
                                            <Select
                                                onValueChange={(value) => field.onChange(parseInt(value))}
                                                defaultValue={field.value.toString()}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select tier" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {[1, 2, 3, 4, 5].map((tier) => (
                                                        <SelectItem key={tier} value={tier.toString()}>
                                                            Tier {tier}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormDescription>
                                                Minimum plan tier required
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="isCore"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-col justify-end">
                                            <div className="flex items-center space-x-2">
                                                <input
                                                    type="checkbox"
                                                    id="isCore"
                                                    checked={field.value}
                                                    onChange={field.onChange}
                                                    disabled={feature.isCore} // Cannot unmark core features
                                                    className="rounded border-gray-300"
                                                />
                                                <FormLabel htmlFor="isCore" className="text-sm font-normal">
                                                    Core Feature
                                                </FormLabel>
                                            </div>
                                            <FormDescription>
                                                Core features cannot be removed
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        {/* Metadata */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-muted-foreground">Advanced</h3>

                            <FormField
                                control={form.control}
                                name="metadata"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Metadata (JSON)</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                {...field}
                                                placeholder='{"key": "value"}'
                                                rows={4}
                                                className="font-mono text-sm"
                                                onChange={(e) => {
                                                    field.onChange(e);
                                                    validateMetadata(e.target.value);
                                                }}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Optional JSON metadata for the feature
                                        </FormDescription>
                                        {metadataError && (
                                            <p className="text-sm font-medium text-destructive">
                                                {metadataError}
                                            </p>
                                        )}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* Impact Analysis */}
                        {showImpactAnalysis && impactAnalysis && (
                            <div className="space-y-4 p-4 border border-yellow-500/20 bg-yellow-500/5 rounded-lg">
                                <div className="flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                    <h3 className="text-sm font-medium">Impact Analysis</h3>
                                </div>

                                {impactAnalysis.tierConflicts.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground">
                                            Tier conflicts detected:
                                        </p>
                                        <div className="space-y-1">
                                            {impactAnalysis.tierConflicts.map((conflict) => (
                                                <div
                                                    key={conflict.planId}
                                                    className="flex items-center gap-2 text-sm"
                                                >
                                                    <Badge variant="destructive" className="text-xs">
                                                        {conflict.planName}
                                                    </Badge>
                                                    <span className="text-muted-foreground">
                                                        {conflict.conflict}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {impactAnalysis.warnings.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground">Warnings:</p>
                                        <ul className="space-y-1">
                                            {impactAnalysis.warnings.map((warning, index) => (
                                                <li key={index} className="text-sm flex items-start gap-2">
                                                    <Info className="h-3 w-3 text-yellow-500 mt-0.5 flex-shrink-0" />
                                                    {warning}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {impactAnalysis.affectedPlans.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground">
                                            Affected plans ({impactAnalysis.affectedPlans.length}):
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {impactAnalysis.affectedPlans.map((plan) => (
                                                <Badge key={plan.id} variant="outline" className="text-xs">
                                                    {plan.name}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleClose}
                                disabled={isLoading}
                            >
                                <X className="h-4 w-4 mr-2" />
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={!hasChanges || hasErrors || isLoading}
                                className={cn(
                                    hasChanges && !hasErrors && 'bg-primary hover:bg-primary/90'
                                )}
                            >
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Save className="h-4 w-4 mr-2" />
                                )}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}