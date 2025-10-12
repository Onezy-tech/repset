"use client"
// Using regular dialog for confirmation since alert-dialog is not available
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
    DialogTrigger,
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
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { AdvancedFeatureFilters, FilterPreset } from '@/types/dragDrop';
import {
    Bookmark,
    Clock,
    Copy,
    Edit,
    MoreVertical,
    Plus,
    Settings,
    Star,
    Trash2,
    Users
} from 'lucide-react';
import { useState } from 'react';

export interface FilterPresetManagerProps {
    presets: FilterPreset[];
    currentFilters: AdvancedFeatureFilters;
    onLoadPreset: (presetId: string) => void;
    onSavePreset: (name: string, description?: string) => void;
    onUpdatePreset: (presetId: string, updates: Partial<FilterPreset>) => void;
    onDeletePreset: (presetId: string) => void;
    onDuplicatePreset?: (presetId: string) => void;
    className?: string;
}

export function FilterPresetManager({
    presets,
    currentFilters,
    onLoadPreset,
    onSavePreset,
    onUpdatePreset,
    onDeletePreset,
    onDuplicatePreset,
    className,
}: FilterPresetManagerProps) {
    const [saveDialog, setSaveDialog] = useState(false);
    const [editDialog, setEditDialog] = useState<string | null>(null);
    const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const [presetName, setPresetName] = useState('');
    const [presetDescription, setPresetDescription] = useState('');

    // Separate system and custom presets
    const systemPresets = presets.filter(p => p.isSystem);
    const customPresets = presets.filter(p => !p.isSystem);

    // Handle save new preset
    const handleSavePreset = () => {
        if (presetName.trim()) {
            onSavePreset(presetName.trim(), presetDescription.trim() || undefined);
            setPresetName('');
            setPresetDescription('');
            setSaveDialog(false);
        }
    };

    // Handle edit preset
    const handleEditPreset = (presetId: string) => {
        const preset = presets.find(p => p.id === presetId);
        if (preset) {
            setPresetName(preset.name);
            setPresetDescription(preset.description || '');
            setEditDialog(presetId);
        }
    };

    // Handle update preset
    const handleUpdatePreset = () => {
        if (editDialog && presetName.trim()) {
            onUpdatePreset(editDialog, {
                name: presetName.trim(),
                description: presetDescription.trim() || undefined,
            });
            setPresetName('');
            setPresetDescription('');
            setEditDialog(null);
        }
    };

    // Handle delete preset
    const handleDeletePreset = (presetId: string) => {
        onDeletePreset(presetId);
        setDeleteDialog(null);
        setConfirmDelete(false);
    };

    // Handle delete confirmation
    const handleDeleteConfirmation = (presetId: string) => {
        setDeleteDialog(presetId);
        setConfirmDelete(true);
    };

    // Handle duplicate preset
    const handleDuplicatePreset = (presetId: string) => {
        const preset = presets.find(p => p.id === presetId);
        if (preset && onDuplicatePreset) {
            onDuplicatePreset(presetId);
        }
    };

    // Get filter summary for a preset
    const getFilterSummary = (filters: AdvancedFeatureFilters): string => {
        const parts: string[] = [];

        if (filters.searchCriteria.query) {
            parts.push(`Search: "${filters.searchCriteria.query}"`);
        }

        if (filters.categories.length > 0) {
            parts.push(`Categories: ${filters.categories.length}`);
        }

        if (filters.tiers.length > 0) {
            parts.push(`Tiers: ${filters.tiers.length}`);
        }

        if (filters.assignmentStatus !== 'all') {
            parts.push(`Status: ${filters.assignmentStatus}`);
        }

        if (filters.coreOnly) {
            parts.push('Core only');
        }

        return parts.length > 0 ? parts.join(', ') : 'No filters';
    };

    // Format date
    const formatDate = (date: Date): string => {
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(date);
    };

    return (
        <Card className={cn('w-full', className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Bookmark className="h-5 w-5" />
                        Filter Presets
                    </CardTitle>
                    <Dialog open={saveDialog} onOpenChange={setSaveDialog}>
                        <DialogTrigger asChild>
                            <Button size="sm" className="h-8">
                                <Plus className="h-4 w-4 mr-2" />
                                Save Current
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Save Filter Preset</DialogTitle>
                                <DialogDescription>
                                    Save your current filter configuration as a preset for quick access.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="preset-name">Preset Name</Label>
                                    <Input
                                        id="preset-name"
                                        placeholder="Enter preset name..."
                                        value={presetName}
                                        onChange={(e) => setPresetName(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="preset-description">Description (Optional)</Label>
                                    <Textarea
                                        id="preset-description"
                                        placeholder="Describe what this preset filters for..."
                                        value={presetDescription}
                                        onChange={(e) => setPresetDescription(e.target.value)}
                                        rows={3}
                                    />
                                </div>
                                <div className="p-3 bg-muted rounded-lg">
                                    <Label className="text-sm font-medium">Current Filters:</Label>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        {getFilterSummary(currentFilters)}
                                    </p>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setSaveDialog(false)}>
                                    Cancel
                                </Button>
                                <Button onClick={handleSavePreset} disabled={!presetName.trim()}>
                                    Save Preset
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* System Presets */}
                {systemPresets.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <Settings className="h-4 w-4 text-muted-foreground" />
                            <Label className="text-sm font-medium">System Presets</Label>
                            <Badge variant="outline" className="text-xs">
                                {systemPresets.length}
                            </Badge>
                        </div>
                        <div className="grid gap-2">
                            {systemPresets.map((preset) => (
                                <Card
                                    key={preset.id}
                                    className="p-3 hover:shadow-sm transition-shadow cursor-pointer"
                                    onClick={() => onLoadPreset(preset.id)}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-medium text-sm">{preset.name}</h4>
                                                <Badge variant="secondary" className="text-xs">
                                                    System
                                                </Badge>
                                            </div>
                                            {preset.description && (
                                                <p className="text-xs text-muted-foreground mb-2">
                                                    {preset.description}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                {getFilterSummary(preset.filters)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 ml-4">
                                            {preset.isDefault && (
                                                <Star className="h-4 w-4 text-yellow-500" />
                                            )}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => onLoadPreset(preset.id)}>
                                                        Apply Preset
                                                    </DropdownMenuItem>
                                                    {onDuplicatePreset && (
                                                        <DropdownMenuItem onClick={() => handleDuplicatePreset(preset.id)}>
                                                            <Copy className="h-4 w-4 mr-2" />
                                                            Duplicate
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Custom Presets */}
                {customPresets.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <Label className="text-sm font-medium">Custom Presets</Label>
                            <Badge variant="outline" className="text-xs">
                                {customPresets.length}
                            </Badge>
                        </div>
                        <div className="grid gap-2">
                            {customPresets.map((preset) => (
                                <Card
                                    key={preset.id}
                                    className="p-3 hover:shadow-sm transition-shadow cursor-pointer"
                                    onClick={() => onLoadPreset(preset.id)}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-medium text-sm">{preset.name}</h4>
                                                {preset.isDefault && (
                                                    <Badge variant="secondary" className="text-xs">
                                                        Default
                                                    </Badge>
                                                )}
                                            </div>
                                            {preset.description && (
                                                <p className="text-xs text-muted-foreground mb-2">
                                                    {preset.description}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground mb-2">
                                                {getFilterSummary(preset.filters)}
                                            </p>
                                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    <span>Created {formatDate(preset.createdAt)}</span>
                                                </div>
                                                {preset.usageCount > 0 && (
                                                    <div className="flex items-center gap-1">
                                                        <Users className="h-3 w-3" />
                                                        <span>Used {preset.usageCount} times</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 ml-4">
                                            {preset.isDefault && (
                                                <Star className="h-4 w-4 text-yellow-500" />
                                            )}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => onLoadPreset(preset.id)}>
                                                        Apply Preset
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleEditPreset(preset.id)}>
                                                        <Edit className="h-4 w-4 mr-2" />
                                                        Edit
                                                    </DropdownMenuItem>
                                                    {onDuplicatePreset && (
                                                        <DropdownMenuItem onClick={() => handleDuplicatePreset(preset.id)}>
                                                            <Copy className="h-4 w-4 mr-2" />
                                                            Duplicate
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        onClick={() => handleDeleteConfirmation(preset.id)}
                                                        className="text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4 mr-2" />
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Empty State */}
                {customPresets.length === 0 && systemPresets.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                        <Bookmark className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p className="text-sm">No saved presets yet.</p>
                        <p className="text-xs mt-2">
                            Save your current filters to create your first preset.
                        </p>
                    </div>
                )}
            </CardContent>

            {/* Edit Preset Dialog */}
            <Dialog open={!!editDialog} onOpenChange={() => setEditDialog(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Filter Preset</DialogTitle>
                        <DialogDescription>
                            Update the name and description of your filter preset.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-preset-name">Preset Name</Label>
                            <Input
                                id="edit-preset-name"
                                placeholder="Enter preset name..."
                                value={presetName}
                                onChange={(e) => setPresetName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-preset-description">Description (Optional)</Label>
                            <Textarea
                                id="edit-preset-description"
                                placeholder="Describe what this preset filters for..."
                                value={presetDescription}
                                onChange={(e) => setPresetDescription(e.target.value)}
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditDialog(null)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdatePreset} disabled={!presetName.trim()}>
                            Update Preset
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Filter Preset</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this filter preset? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={() => deleteDialog && handleDeletePreset(deleteDialog)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}