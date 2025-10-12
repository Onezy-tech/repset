"use client"


import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { BulkOperation, BulkOperationResult, FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { PermissionLevel } from '@prisma/client';
import {
    AlertTriangle,
    CheckCircle,
    Info,
    Loader2,
    Move,
    Plus,
    Trash2,
    X,
    XCircle
} from 'lucide-react';
import { useMemo, useState } from 'react';

export interface BulkSelectionPanelProps {
    selectedFeatures: FeatureDefinition[];
    availablePlans: PlatformPlan[];
    onBulkAssign: (operation: BulkOperation) => Promise<BulkOperationResult>;
    onBulkRemove: (operation: BulkOperation) => Promise<BulkOperationResult>;
    onBulkMove: (operation: BulkOperation) => Promise<BulkOperationResult>;
    onClearSelection: () => void;
    onRemoveFromSelection: (featureId: string) => void;
    isLoading?: boolean;
    lastResult?: BulkOperationResult | null;
    className?: string;
}

type BulkOperationType = 'assign' | 'remove' | 'move';

interface OperationState {
    type: BulkOperationType | null;
    targetPlanId: string;
    sourcePlanId: string;
    permissionLevel: PermissionLevel;
    isExecuting: boolean;
}

export function BulkSelectionPanel({
    selectedFeatures,
    availablePlans,
    onBulkAssign,
    onBulkRemove,
    onBulkMove,
    onClearSelection,
    onRemoveFromSelection,
    isLoading = false,
    lastResult,
    className,
}: BulkSelectionPanelProps) {
    const [operationState, setOperationState] = useState<OperationState>({
        type: null,
        targetPlanId: '',
        sourcePlanId: '',
        permissionLevel: PermissionLevel.READ,
        isExecuting: false,
    });

    // Calculate selection stats
    const selectionStats = useMemo(() => {
        const coreFeatures = selectedFeatures.filter(f => f.isCore).length;
        const nonCoreFeatures = selectedFeatures.length - coreFeatures;
        const categories = [...new Set(selectedFeatures.map(f => f.category))];
        const tiers = [...new Set(selectedFeatures.map(f => f.requiredPlanTier))].sort((a, b) => a - b);

        return {
            total: selectedFeatures.length,
            coreFeatures,
            nonCoreFeatures,
            categories,
            tiers,
        };
    }, [selectedFeatures]);

    // Get available plans sorted by tier
    const sortedPlans = useMemo(() => {
        return [...availablePlans].sort((a, b) => a.tier - b.tier);
    }, [availablePlans]);

    // Handle operation execution
    const executeOperation = async () => {
        if (!operationState.type || selectedFeatures.length === 0) return;

        setOperationState(prev => ({ ...prev, isExecuting: true }));

        try {
            const operation: BulkOperation = {
                type: operationState.type,
                featureIds: selectedFeatures.map(f => f.id),
                targetPlanId: operationState.targetPlanId || undefined,
                sourcePlanId: operationState.sourcePlanId || undefined,
                permissionLevel: operationState.permissionLevel,
            };

            let result: BulkOperationResult;

            switch (operationState.type) {
                case 'assign':
                    result = await onBulkAssign(operation);
                    break;
                case 'remove':
                    result = await onBulkRemove(operation);
                    break;
                case 'move':
                    result = await onBulkMove(operation);
                    break;
                default:
                    throw new Error('Invalid operation type');
            }

            // Reset operation state after successful execution
            if (result.summary.failed === 0) {
                setOperationState({
                    type: null,
                    targetPlanId: '',
                    sourcePlanId: '',
                    permissionLevel: PermissionLevel.READ,
                    isExecuting: false,
                });
            }
        } catch (error) {
            console.error('Bulk operation failed:', error);
        } finally {
            setOperationState(prev => ({ ...prev, isExecuting: false }));
        }
    };

    // Check if operation can be executed
    const canExecuteOperation = useMemo(() => {
        if (!operationState.type || selectedFeatures.length === 0 || operationState.isExecuting) {
            return false;
        }

        switch (operationState.type) {
            case 'assign':
                return !!operationState.targetPlanId;
            case 'remove':
                return !!operationState.sourcePlanId;
            case 'move':
                return !!operationState.targetPlanId && !!operationState.sourcePlanId &&
                    operationState.targetPlanId !== operationState.sourcePlanId;
            default:
                return false;
        }
    }, [operationState, selectedFeatures.length]);

    // Get operation button text
    const getOperationButtonText = () => {
        if (operationState.isExecuting) {
            return 'Executing...';
        }

        switch (operationState.type) {
            case 'assign':
                return `Assign ${selectedFeatures.length} feature${selectedFeatures.length === 1 ? '' : 's'}`;
            case 'remove':
                return `Remove ${selectedFeatures.length} feature${selectedFeatures.length === 1 ? '' : 's'}`;
            case 'move':
                return `Move ${selectedFeatures.length} feature${selectedFeatures.length === 1 ? '' : 's'}`;
            default:
                return 'Select Operation';
        }
    };

    // Get operation icon
    const getOperationIcon = () => {
        if (operationState.isExecuting) {
            return <Loader2 className="h-4 w-4 animate-spin" />;
        }

        switch (operationState.type) {
            case 'assign':
                return <Plus className="h-4 w-4" />;
            case 'remove':
                return <Trash2 className="h-4 w-4" />;
            case 'move':
                return <Move className="h-4 w-4" />;
            default:
                return null;
        }
    };

    if (selectedFeatures.length === 0) {
        return null;
    }

    return (
        <Card className={cn('border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20', className)}>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-blue-600" />
                        Bulk Operations
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClearSelection}
                        className="h-8 w-8 p-0"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Selection Summary */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                            {selectionStats.total} feature{selectionStats.total === 1 ? '' : 's'} selected
                        </span>
                        <div className="flex gap-1">
                            {selectionStats.coreFeatures > 0 && (
                                <Badge variant="secondary" className="text-xs">
                                    {selectionStats.coreFeatures} core
                                </Badge>
                            )}
                            {selectionStats.categories.map(category => (
                                <Badge key={category} variant="outline" className="text-xs capitalize">
                                    {category}
                                </Badge>
                            ))}
                        </div>
                    </div>

                    {/* Tier Requirements */}
                    {selectionStats.tiers.length > 0 && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Info className="h-3 w-3" />
                            <span>Tier requirements: {selectionStats.tiers.join(', ')}</span>
                        </div>
                    )}
                </div>

                <Separator />

                {/* Operation Selection */}
                <div className="space-y-3">
                    <div className="flex gap-2">
                        <Button
                            variant={operationState.type === 'assign' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setOperationState(prev => ({
                                ...prev,
                                type: prev.type === 'assign' ? null : 'assign'
                            }))}
                            className="flex-1"
                        >
                            <Plus className="h-4 w-4 mr-1" />
                            Assign
                        </Button>
                        <Button
                            variant={operationState.type === 'remove' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setOperationState(prev => ({
                                ...prev,
                                type: prev.type === 'remove' ? null : 'remove'
                            }))}
                            className="flex-1"
                        >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                        </Button>
                        <Button
                            variant={operationState.type === 'move' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setOperationState(prev => ({
                                ...prev,
                                type: prev.type === 'move' ? null : 'move'
                            }))}
                            className="flex-1"
                        >
                            <Move className="h-4 w-4 mr-1" />
                            Move
                        </Button>
                    </div>

                    {/* Operation Configuration */}
                    {operationState.type && (
                        <div className="space-y-3 p-3 bg-background rounded-md border">
                            {/* Target Plan Selection (for assign and move) */}
                            {(operationState.type === 'assign' || operationState.type === 'move') && (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        {operationState.type === 'assign' ? 'Assign to Plan' : 'Move to Plan'}
                                    </label>
                                    <Select
                                        value={operationState.targetPlanId}
                                        onValueChange={(value) => setOperationState(prev => ({
                                            ...prev,
                                            targetPlanId: value
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select target plan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sortedPlans.map((plan) => (
                                                <SelectItem key={plan.id} value={plan.id}>
                                                    <div className="flex items-center gap-2">
                                                        <span>{plan.name}</span>
                                                        <Badge variant="outline" className="text-xs">
                                                            Tier {plan.tier}
                                                        </Badge>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Source Plan Selection (for remove and move) */}
                            {(operationState.type === 'remove' || operationState.type === 'move') && (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        {operationState.type === 'remove' ? 'Remove from Plan' : 'Move from Plan'}
                                    </label>
                                    <Select
                                        value={operationState.sourcePlanId}
                                        onValueChange={(value) => setOperationState(prev => ({
                                            ...prev,
                                            sourcePlanId: value
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select source plan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sortedPlans.map((plan) => (
                                                <SelectItem key={plan.id} value={plan.id}>
                                                    <div className="flex items-center gap-2">
                                                        <span>{plan.name}</span>
                                                        <Badge variant="outline" className="text-xs">
                                                            Tier {plan.tier}
                                                        </Badge>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Permission Level Selection (for assign and move) */}
                            {(operationState.type === 'assign' || operationState.type === 'move') && (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Permission Level</label>
                                    <Select
                                        value={operationState.permissionLevel}
                                        onValueChange={(value) => setOperationState(prev => ({
                                            ...prev,
                                            permissionLevel: value as PermissionLevel
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={PermissionLevel.READ}>Read Only</SelectItem>
                                            <SelectItem value={PermissionLevel.LIMITED}>Limited Access</SelectItem>
                                            <SelectItem value={PermissionLevel.FULL}>Full Access</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Core Feature Warning */}
                            {selectionStats.coreFeatures > 0 && operationState.type === 'remove' && (
                                <div className="flex items-center gap-2 p-2 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                                    <span className="text-xs text-yellow-700 dark:text-yellow-300">
                                        {selectionStats.coreFeatures} core feature{selectionStats.coreFeatures === 1 ? '' : 's'} cannot be removed
                                    </span>
                                </div>
                            )}

                            {/* Execute Button */}
                            <Button
                                onClick={executeOperation}
                                disabled={!canExecuteOperation || isLoading}
                                className="w-full"
                                size="sm"
                            >
                                {getOperationIcon()}
                                <span className="ml-2">{getOperationButtonText()}</span>
                            </Button>
                        </div>
                    )}
                </div>

                {/* Last Operation Result */}
                {lastResult && (
                    <>
                        <Separator />
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                {lastResult.summary.failed === 0 ? (
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                ) : (
                                    <XCircle className="h-4 w-4 text-red-600" />
                                )}
                                <span className="text-sm font-medium">
                                    Last Operation Result
                                </span>
                            </div>

                            <div className="text-xs space-y-1">
                                <div className="flex justify-between">
                                    <span>Successful:</span>
                                    <Badge variant="secondary" className="text-xs">
                                        {lastResult.summary.successful}
                                    </Badge>
                                </div>
                                {lastResult.summary.failed > 0 && (
                                    <div className="flex justify-between">
                                        <span>Failed:</span>
                                        <Badge variant="destructive" className="text-xs">
                                            {lastResult.summary.failed}
                                        </Badge>
                                    </div>
                                )}
                            </div>

                            {/* Failed Items Details */}
                            {lastResult.failed.length > 0 && (
                                <div className="mt-2 p-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-md">
                                    <div className="text-xs text-red-700 dark:text-red-300 space-y-1">
                                        <div className="font-medium">Failed operations:</div>
                                        {lastResult.failed.slice(0, 3).map((failure, index) => (
                                            <div key={index} className="truncate">
                                                • {failure.reason}
                                            </div>
                                        ))}
                                        {lastResult.failed.length > 3 && (
                                            <div>... and {lastResult.failed.length - 3} more</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Selected Features List (collapsible) */}
                <Separator />
                <div className="space-y-2">
                    <div className="text-sm font-medium">Selected Features</div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                        {selectedFeatures.map((feature) => (
                            <div
                                key={feature.id}
                                className="flex items-center justify-between p-2 bg-background rounded border text-xs"
                            >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <span className="truncate font-medium">{feature.name}</span>
                                    <Badge variant="outline" className="text-xs capitalize">
                                        {feature.category}
                                    </Badge>
                                    {feature.isCore && (
                                        <Badge variant="secondary" className="text-xs">
                                            Core
                                        </Badge>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onRemoveFromSelection(feature.id)}
                                    className="h-6 w-6 p-0 ml-2"
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}