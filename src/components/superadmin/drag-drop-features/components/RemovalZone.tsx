"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
    DraggedItem,
    DropTarget,
    FeatureDefinition
} from '@/types/dragDrop';
import { useDroppable } from '@dnd-kit/core';
import {
    AlertTriangle,
    Shield,
    Trash2,
    X
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    coreFeatureProtection,
    validation,
    visualFeedback
} from '../utils/dragDropHelpers';

export interface RemovalZoneProps {
    draggedItem: DraggedItem | null;
    allFeatures: FeatureDefinition[];
    onFeatureRemove?: (featureIds: string[], sourcePlanId: string) => Promise<void>;
    onRemovalCancel?: () => void;
    className?: string;
    position?: 'bottom' | 'side' | 'floating';
    showConfirmation?: boolean;
}

interface RemovalConfirmation {
    featureIds: string[];
    sourcePlanId: string;
    features: FeatureDefinition[];
    coreFeatures: FeatureDefinition[];
    nonCoreFeatures: FeatureDefinition[];
}

export function RemovalZone({
    draggedItem,
    allFeatures,
    onFeatureRemove,
    onRemovalCancel,
    className,
    position = 'bottom',
    showConfirmation = true,
}: RemovalZoneProps) {
    const [confirmationData, setConfirmationData] = useState<RemovalConfirmation | null>(null);
    const [isRemoving, setIsRemoving] = useState(false);
    const [showConfirmationDialog, setShowConfirmationDialog] = useState(false);

    const dropZoneId = 'removal-zone';

    // Set up droppable
    const { isOver, setNodeRef } = useDroppable({
        id: dropZoneId,
        data: {
            type: 'removal',
            canAccept: true,
        },
    });

    // Validation for current drag operation
    const dropValidation = useMemo(() => {
        if (!draggedItem) return null;

        const target: DropTarget = {
            type: 'removal',
            canAccept: true,
        };

        return validation.validateRemovalDrop(draggedItem, allFeatures);
    }, [draggedItem, allFeatures]);

    // Get dragged features info
    const draggedFeaturesInfo = useMemo(() => {
        if (!draggedItem) return null;

        const features = allFeatures.filter(f => draggedItem.featureIds.includes(f.id));
        const coreFeatures = coreFeatureProtection.getCoreFeatures(features);
        const nonCoreFeatures = coreFeatureProtection.getNonCoreFeatures(features);

        return {
            features,
            coreFeatures,
            nonCoreFeatures,
            canRemoveAny: nonCoreFeatures.length > 0,
            canRemoveAll: coreFeatures.length === 0,
        };
    }, [draggedItem, allFeatures]);

    // Visual feedback styles
    const dropZoneStyle = useMemo(() => {
        if (!draggedItem) return {};

        const isValid = dropValidation?.canDrop ?? false;
        return visualFeedback.getDropZoneStyle(isValid, isOver);
    }, [draggedItem, dropValidation, isOver]);

    // Handle drop operation
    const handleDrop = async (featureIds: string[], sourcePlanId: string) => {
        if (!onFeatureRemove) return;

        try {
            setIsRemoving(true);
            await onFeatureRemove(featureIds, sourcePlanId);
        } catch (error) {
            console.error('Failed to remove features:', error);
        } finally {
            setIsRemoving(false);
            setConfirmationData(null);
            setShowConfirmationDialog(false);
        }
    };

    // Handle confirmation
    const handleConfirmRemoval = () => {
        if (!confirmationData) return;

        // If we have core features, only remove non-core ones
        const featuresToRemove = confirmationData.coreFeatures.length > 0
            ? confirmationData.nonCoreFeatures.map(f => f.id)
            : confirmationData.featureIds;

        if (featuresToRemove.length > 0) {
            handleDrop(featuresToRemove, confirmationData.sourcePlanId);
        } else {
            setConfirmationData(null);
            setShowConfirmationDialog(false);
        }
    };

    // Prepare confirmation data when drop occurs
    const prepareConfirmation = (draggedItem: DraggedItem) => {
        if (!draggedItem.sourcePlanId) return;

        const features = allFeatures.filter(f => draggedItem.featureIds.includes(f.id));
        const coreFeatures = coreFeatureProtection.getCoreFeatures(features);
        const nonCoreFeatures = coreFeatureProtection.getNonCoreFeatures(features);

        setConfirmationData({
            featureIds: draggedItem.featureIds,
            sourcePlanId: draggedItem.sourcePlanId,
            features,
            coreFeatures,
            nonCoreFeatures,
        });

        if (showConfirmation) {
            setShowConfirmationDialog(true);
        } else {
            handleConfirmRemoval();
        }
    };

    // Position-specific styles
    const positionStyles = {
        bottom: "fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50",
        side: "fixed right-4 top-1/2 transform -translate-y-1/2 z-50",
        floating: "fixed bottom-4 right-4 z-50",
    };

    // Render removal zone content
    const renderContent = () => {
        if (!draggedItem) {
            return (
                <div className="flex items-center justify-center p-6 text-gray-400">
                    <div className="text-center space-y-2">
                        <Trash2 className="h-8 w-8 mx-auto" />
                        <div className="text-sm font-medium">Removal Zone</div>
                        <div className="text-xs">Drag features here to remove them</div>
                    </div>
                </div>
            );
        }

        const canDrop = dropValidation?.canDrop ?? false;
        const message = dropValidation?.message || '';

        return (
            <div className="flex items-center justify-center p-6">
                <div className="text-center space-y-3">
                    <div className={cn(
                        "flex items-center justify-center w-12 h-12 rounded-full mx-auto",
                        canDrop
                            ? "bg-red-100 text-red-600"
                            : "bg-gray-100 text-gray-400"
                    )}>
                        {canDrop ? (
                            <Trash2 className="h-6 w-6" />
                        ) : (
                            <X className="h-6 w-6" />
                        )}
                    </div>

                    <div className="space-y-1">
                        <div className={cn(
                            "text-sm font-medium",
                            canDrop ? "text-red-700" : "text-gray-500"
                        )}>
                            {canDrop ? "Drop to Remove" : "Cannot Remove"}
                        </div>

                        <div className="text-xs text-gray-600 max-w-48">
                            {message}
                        </div>

                        {draggedFeaturesInfo && (
                            <div className="flex items-center justify-center space-x-2 mt-2">
                                <Badge variant="outline" className="text-xs">
                                    {draggedFeaturesInfo.features.length} feature{draggedFeaturesInfo.features.length !== 1 ? 's' : ''}
                                </Badge>

                                {draggedFeaturesInfo.coreFeatures.length > 0 && (
                                    <Badge variant="destructive" className="text-xs">
                                        {draggedFeaturesInfo.coreFeatures.length} core
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    // Render simple confirmation dialog
    const renderConfirmationDialog = () => {
        if (!confirmationData || !showConfirmationDialog) return null;

        const { features, coreFeatures, nonCoreFeatures } = confirmationData;
        const hasCore = coreFeatures.length > 0;
        const hasNonCore = nonCoreFeatures.length > 0;

        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <Card className="max-w-md mx-4">
                    <CardContent className="p-6">
                        <div className="space-y-4">
                            <div className="flex items-center space-x-2">
                                <AlertTriangle className="h-5 w-5 text-amber-500" />
                                <h3 className="text-lg font-semibold">Confirm Feature Removal</h3>
                            </div>

                            <p className="text-sm text-gray-600">
                                You are about to remove {features.length} feature{features.length !== 1 ? 's' : ''} from the plan.
                            </p>

                            {hasCore && (
                                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
                                    <div className="flex items-start space-x-2">
                                        <Shield className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                        <div className="text-sm">
                                            <div className="font-medium text-amber-800 mb-1">
                                                Core Features Protected
                                            </div>
                                            <div className="text-amber-700">
                                                {coreFeatures.length} core feature{coreFeatures.length !== 1 ? 's' : ''} cannot be removed.
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {hasNonCore && (
                                <div className="space-y-2">
                                    <div className="text-sm font-medium text-gray-900">
                                        {hasCore ? 'Removable features:' : 'Features to remove:'}
                                    </div>
                                    <div className="text-sm text-gray-700">
                                        {nonCoreFeatures.length} feature{nonCoreFeatures.length !== 1 ? 's' : ''} will be removed.
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end space-x-2 pt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setConfirmationData(null);
                                        setShowConfirmationDialog(false);
                                    }}
                                >
                                    Cancel
                                </Button>
                                {hasNonCore && (
                                    <Button
                                        onClick={handleConfirmRemoval}
                                        disabled={isRemoving}
                                        className="bg-red-600 hover:bg-red-700"
                                    >
                                        {isRemoving ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                                                Removing...
                                            </>
                                        ) : (
                                            <>
                                                Remove {nonCoreFeatures.length} Feature{nonCoreFeatures.length !== 1 ? 's' : ''}
                                            </>
                                        )}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    };

    // Don't render if no drag operation or can't remove from pool
    if (!draggedItem || draggedItem.sourceType !== 'plan') {
        return null;
    }

    return (
        <>
            <Card
                ref={setNodeRef}
                className={cn(
                    "transition-all duration-200 border-2 border-dashed",
                    positionStyles[position],
                    draggedItem && dropValidation?.canDrop
                        ? "border-red-300 bg-red-50 hover:border-red-400 hover:bg-red-100"
                        : "border-gray-300 bg-gray-50",
                    isOver && dropValidation?.canDrop && "border-red-500 bg-red-100 shadow-lg",
                    isOver && !dropValidation?.canDrop && "border-gray-400 bg-gray-100",
                    className
                )}
                style={dropZoneStyle}
            >
                <CardContent className="p-0">
                    {renderContent()}
                </CardContent>

                {/* Drop indicator overlay */}
                {isOver && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-10 rounded-lg">
                        <div className={cn(
                            "px-3 py-1 rounded-md text-sm font-medium",
                            dropValidation?.canDrop
                                ? "bg-red-100 text-red-800 border border-red-200"
                                : "bg-gray-100 text-gray-800 border border-gray-200"
                        )}>
                            {dropValidation?.canDrop
                                ? `Remove ${draggedItem.featureIds.length} feature(s)`
                                : "Cannot remove these features"
                            }
                        </div>
                    </div>
                )}
            </Card>

            {/* Confirmation dialog */}
            {renderConfirmationDialog()}
        </>
    );
}