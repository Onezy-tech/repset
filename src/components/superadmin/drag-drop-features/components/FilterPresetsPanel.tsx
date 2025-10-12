'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { AdvancedFeatureFilters, FilterPreset } from '@/types/dragDrop';
import {
    Bookmark,
    BookmarkPlus,
    Edit,
    MoreVertical,
    Save,
    Star,
    Trash2
} from 'lucide-react';
import { useCallback, useState } from 'react';

export interface FilterPresetsPanelProps {
    presets: FilterPreset[];
    currentFilters: AdvancedFeatureFilters;
    onPresetSelect: (preset: FilterPreset) => void;
    onPresetSave: (preset: Omit<FilterPreset, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void;
    onPresetUpdate: (id: string, updates: Partial<FilterPreset>) => void;
    onPresetDelete: (id: string) => void;
    className?: string;
}

interface SavePresetDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string, description: string, isDefault: boolean) => void;
    initialName?: string;
    initialDescription?: string;
    initialIsDefault?: boolean;
}

function SavePresetDialog({
    isOpen,
    onClose,
    onSave,
    initialName = '',
    initialDescription = '',
    initialIsDefault = false,
}: SavePresetDialogProps) {
    const [name, setName] = useState(initialName);
    const [description, setDescription] = useState(initialDescription);
    const [isDefault, setIsDefault] = useState(initialIsDefault);

    const handleSave = useCallback(() => {
        if (name.trim()) {
            onSave(name.trim(), description.trim(), isDefault);
            onClose();
            setName('');
            setDescription('');
            setIsDefault(false);
        }
    }, [name, description, isDefault, onSave, onClose]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Save Filter Preset</DialogTitle>
                    <DialogDescription>
                        Save your current filter configuration as a preset for quick access later.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="preset-name">Preset Name</Label>
                        <Input
                            id="preset-name"
                            placeholder="Enter preset name..."
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="preset-description">Description (Optional)</Label>
                        <Textarea
                            id="preset-description"
                            placeholder="Describe what this preset is for..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                        />
                    </div>

                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="is-default"
                            checked={isDefault}
                            onChange={(e) => setIsDefault(e.target.checked)}
                            className="rounded"
                        />
                        <Label htmlFor="is-default">Set as default preset</Label>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={!name.trim()}>
                        <Save className="h-4 w-4 mr-2" />
                        Save Preset
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function FilterPresetsPanel({
    presets,
    currentFilters,
    onPresetSelect,
    onPresetSave,
    onPresetUpdate,
    onPresetDelete,
    className,
}: FilterPresetsPanelProps) {
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [editingPreset, setEditingPreset] = useState<FilterPreset | null>(null);

    // System presets (built-in)
    const systemPresets = presets.filter(p => p.isSystem);
    const userPresets = presets.filter(p => !p.isSystem);

    // Handle preset selection
    const handlePresetSelect = useCallback((preset: FilterPreset) => {
        onPresetSelect(preset);
        // Update usage count
        onPresetUpdate(preset.id, { usageCount: preset.usageCount + 1 });
    }, [onPresetSelect, onPresetUpdate]);

    // Handle save new preset
    const handleSavePreset = useCallback((name: string, description: string, isDefault: boolean) => {
        onPresetSave({
            name,
            description,
            filters: currentFilters,
            isDefault,
            isSystem: false,
        });
    }, [currentFilters, onPresetSave]);

    // Handle edit preset
    const handleEditPreset = useCallback((preset: FilterPreset) => {
        setEditingPreset(preset);
        setShowSaveDialog(true);
    }, []);

    // Handle update preset
    const handleUpdatePreset = useCallback((name: string, description: string, isDefault: boolean) => {
        if (editingPreset) {
            onPresetUpdate(editingPreset.id, {
                name,
                description,
                filters: currentFilters,
                isDefault,
            });
            setEditingPreset(null);
        }
    }, [editingPreset, currentFilters, onPresetUpdate]);

    // Get preset summary
    const getPresetSummary = useCallback((preset: FilterPreset) => {
        const { filters } = preset;
        const parts = [];

        if (filters.searchCriteria.query) {
            parts.push(`Search: "${filters.searchCriteria.query}"`);
        }
        if (filters.categories.length > 0) {
            parts.push(`${filters.categories.length} categories`);
        }
        if (filters.tiers.length > 0) {
            parts.push(`${filters.tiers.length} tiers`);
        }
        if (filters.assignmentStatus !== 'all') {
            parts.push(filters.assignmentStatus);
        }
        if (filters.coreOnly) {
            parts.push('core only');
        }

        return parts.length > 0 ? parts.join(', ') : 'No filters';
    }, []);

    return (
        <>
            <Card className={cn('w-80', className)}>
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Bookmark className="h-5 w-5" />
                            Filter Presets
                        </CardTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowSaveDialog(true)}
                            className="h-8 px-2"
                        >
                            <BookmarkPlus className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    <ScrollArea className="h-[400px]">
                        <div className="p-4 space-y-4">
                            {/* System Presets */}
                            {systemPresets.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Star className="h-4 w-4" />
                                        System Presets
                                    </div>
                                    {systemPresets.map((preset) => (
                                        <PresetCard
                                            key={preset.id}
                                            preset={preset}
                                            onSelect={() => handlePresetSelect(preset)}
                                            onEdit={() => handleEditPreset(preset)}
                                            onDelete={() => onPresetDelete(preset.id)}
                                            getSummary={getPresetSummary}
                                            canEdit={false}
                                            canDelete={false}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* User Presets */}
                            {userPresets.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Bookmark className="h-4 w-4" />
                                        My Presets
                                    </div>
                                    {userPresets.map((preset) => (
                                        <PresetCard
                                            key={preset.id}
                                            preset={preset}
                                            onSelect={() => handlePresetSelect(preset)}
                                            onEdit={() => handleEditPreset(preset)}
                                            onDelete={() => onPresetDelete(preset.id)}
                                            getSummary={getPresetSummary}
                                            canEdit={true}
                                            canDelete={true}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Empty State */}
                            {presets.length === 0 && (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Bookmark className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                    <p className="text-sm">No saved presets</p>
                                    <p className="text-xs mt-1">
                                        Save your current filters as a preset for quick access
                                    </p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            <SavePresetDialog
                isOpen={showSaveDialog}
                onClose={() => {
                    setShowSaveDialog(false);
                    setEditingPreset(null);
                }}
                onSave={editingPreset ? handleUpdatePreset : handleSavePreset}
                initialName={editingPreset?.name}
                initialDescription={editingPreset?.description}
                initialIsDefault={editingPreset?.isDefault}
            />
        </>
    );
}

interface PresetCardProps {
    preset: FilterPreset;
    onSelect: () => void;
    onEdit: () => void;
    onDelete: () => void;
    getSummary: (preset: FilterPreset) => string;
    canEdit: boolean;
    canDelete: boolean;
}

function PresetCard({
    preset,
    onSelect,
    onEdit,
    onDelete,
    getSummary,
    canEdit,
    canDelete,
}: PresetCardProps) {
    return (
        <div className="group p-3 border rounded-lg hover:bg-muted/50 transition-colors">
            <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0 cursor-pointer" onClick={onSelect}>
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm truncate">{preset.name}</h4>
                        {preset.isDefault && (
                            <Badge variant="secondary" className="text-xs">
                                Default
                            </Badge>
                        )}
                    </div>
                    {preset.description && (
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                            {preset.description}
                        </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                        {getSummary(preset)}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <span>Used {preset.usageCount} times</span>
                        <span>•</span>
                        <span>{new Date(preset.updatedAt).toLocaleDateString()}</span>
                    </div>
                </div>

                {(canEdit || canDelete) && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {canEdit && (
                                <DropdownMenuItem onClick={onEdit}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                </DropdownMenuItem>
                            )}
                            {canEdit && canDelete && <DropdownMenuSeparator />}
                            {canDelete && (
                                <DropdownMenuItem onClick={onDelete} className="text-destructive">
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
}