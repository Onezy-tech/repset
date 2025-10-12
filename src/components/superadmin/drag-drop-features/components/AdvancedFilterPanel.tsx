"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
    AdvancedFeatureFilters,
    FeatureDefinition,
    FilterPreset,
    PlatformPlan,
    SearchCriteria,
} from '@/types/dragDrop';
import {
    BookmarkPlus,
    ChevronDown,
    Download,
    Filter,
    MoreVertical,
    RotateCcw,
    Save,
    Search,
    Settings,
    Upload,
    X,
} from 'lucide-react';
import { useCallback, useState } from 'react';

export interface AdvancedFilterPanelProps {
    features: FeatureDefinition[];
    plans?: PlatformPlan[];
    filters: AdvancedFeatureFilters;
    onFiltersChange: (filters: AdvancedFeatureFilters) => void;
    presets: FilterPreset[];
    onSavePreset: (name: string, description?: string) => void;
    onLoadPreset: (presetId: string) => void;
    onDeletePreset: (presetId: string) => void;
    onExportFilters: () => string;
    onImportFilters: (filtersJson: string) => boolean;
    onClose?: () => void;
    className?: string;
    filterStats: {
        totalFeatures: number;
        filteredFeatures: number;
        categories: Record<string, number>;
        tiers: Record<number, number>;
        assignmentStats: {
            assigned: number;
            unassigned: number;
        };
        searchMatches: number;
    };
    hasActiveFilters: boolean;
    onResetFilters: () => void;
}

export function AdvancedFilterPanel({
    features,
    plans = [],
    filters,
    onFiltersChange,
    presets,
    onSavePreset,
    onLoadPreset,
    onDeletePreset,
    onExportFilters,
    onImportFilters,
    onClose,
    className,
    filterStats,
    hasActiveFilters,
    onResetFilters,
}: AdvancedFilterPanelProps) {
    // Local state for dialogs
    const [showSavePresetDialog, setShowSavePresetDialog] = useState(false);
    const [showSearchSettings, setShowSearchSettings] = useState(false);
    const [presetName, setPresetName] = useState('');
    const [presetDescription, setPresetDescription] = useState('');

    // Update search criteria
    const updateSearchCriteria = useCallback((updates: Partial<SearchCriteria>) => {
        onFiltersChange({
            ...filters,
            searchCriteria: { ...filters.searchCriteria, ...updates },
        });
    }, [filters, onFiltersChange]);

    // Handle basic filter changes
    const handleCategoryChange = useCallback((category: string, checked: boolean) => {
        const newCategories = checked
            ? [...filters.categories, category]
            : filters.categories.filter(c => c !== category);

        onFiltersChange({
            ...filters,
            categories: newCategories,
        });
    }, [filters, onFiltersChange]);

    const handleTierChange = useCallback((tier: number, checked: boolean) => {
        const newTiers = checked
            ? [...filters.tiers, tier]
            : filters.tiers.filter(t => t !== tier);

        onFiltersChange({
            ...filters,
            tiers: newTiers,
        });
    }, [filters, onFiltersChange]);

    // Handle preset operations
    const handleSavePreset = useCallback(() => {
        if (presetName.trim()) {
            onSavePreset(presetName.trim(), presetDescription.trim() || undefined);
            setPresetName('');
            setPresetDescription('');
            setShowSavePresetDialog(false);
        }
    }, [presetName, presetDescription, onSavePreset]);

    const handleExportFilters = useCallback(() => {
        const filtersJson = onExportFilters();
        const blob = new Blob([filtersJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `feature-filters-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, [onExportFilters]);

    const handleImportFilters = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                if (content) {
                    const success = onImportFilters(content);
                    if (!success) {
                        alert('Failed to import filters. Please check the file format.');
                    }
                }
            };
            reader.readAsText(file);
        }
        // Reset the input
        event.target.value = '';
    }, [onImportFilters]);

    // Get available categories and tiers
    const availableCategories = Object.keys(filterStats.categories).sort();
    const availableTiers = Object.keys(filterStats.tiers).map(Number).sort((a, b) => a - b);

    // Get category color
    const getCategoryColor = (category: string) => {
        const colors = {
            core: 'text-blue-400',
            analytics: 'text-purple-400',
            staff: 'text-green-400',
            communication: 'text-orange-400',
            advanced: 'text-red-400',
            support: 'text-yellow-400',
        };
        return colors[category as keyof typeof colors] || 'text-gray-400';
    };

    return (
        <Card className={cn('w-96 h-full flex flex-col', className)}>
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Filter className="h-5 w-5" />
                        Advanced Filters
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {/* Preset dropdown */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 px-2">
                                    <BookmarkPlus className="h-4 w-4" />
                                    <ChevronDown className="h-3 w-3 ml-1" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem onClick={() => setShowSavePresetDialog(true)}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Current Filters
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {presets.map((preset) => (
                                    <div key={preset.id} className="flex items-center">
                                        <DropdownMenuItem
                                            className="flex-1"
                                            onClick={() => onLoadPreset(preset.id)}
                                        >
                                            <div className="flex-1">
                                                <div className="font-medium">{preset.name}</div>
                                                {preset.description && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {preset.description}
                                                    </div>
                                                )}
                                            </div>
                                            {preset.isSystem && (
                                                <Badge variant="outline" className="text-xs ml-2">
                                                    System
                                                </Badge>
                                            )}
                                        </DropdownMenuItem>
                                        {!preset.isSystem && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0 mr-2"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDeletePreset(preset.id);
                                                }}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                                {presets.length === 0 && (
                                    <DropdownMenuItem disabled>
                                        No saved presets
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {/* More options */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={handleExportFilters}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Export Filters
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <label className="cursor-pointer">
                                        <Upload className="h-4 w-4 mr-2" />
                                        Import Filters
                                        <input
                                            type="file"
                                            accept=".json"
                                            className="hidden"
                                            onChange={handleImportFilters}
                                        />
                                    </label>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setShowSearchSettings(true)}>
                                    <Settings className="h-4 w-4 mr-2" />
                                    Search Settings
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onResetFilters}
                                className="h-8 px-2"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}
                        {onClose && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onClose}
                                className="h-8 w-8 p-0"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filter Stats */}
                <div className="text-sm text-muted-foreground">
                    Showing {filterStats.filteredFeatures} of {filterStats.totalFeatures} features
                    {hasActiveFilters && (
                        <Badge variant="secondary" className="ml-2">
                            Filtered
                        </Badge>
                    )}
                </div>
            </CardHeader>

            <CardContent className="flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto space-y-6">
                    {/* Advanced Search */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-sm font-medium">Advanced Search</Label>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowSearchSettings(true)}
                                className="h-6 px-2 text-xs"
                            >
                                <Settings className="h-3 w-3 mr-1" />
                                Settings
                            </Button>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Advanced search..."
                                value={filters.searchCriteria.query}
                                onChange={(e) => updateSearchCriteria({ query: e.target.value })}
                                className="pl-10"
                            />
                        </div>
                        {filters.searchCriteria.query && (
                            <div className="text-xs text-muted-foreground">
                                {filterStats.searchMatches} matches found
                                {filters.searchCriteria.useRegex && ' (regex)'}
                                {!filters.searchCriteria.caseSensitive && ' (case insensitive)'}
                            </div>
                        )}
                    </div>

                    <Separator />

                    {/* Assignment Status */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Assignment Status</Label>
                        <Select
                            value={filters.assignmentStatus}
                            onValueChange={(value) => onFiltersChange({
                                ...filters,
                                assignmentStatus: value as any,
                            })}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All Features ({filterStats.totalFeatures})
                                </SelectItem>
                                <SelectItem value="assigned">
                                    Assigned ({filterStats.assignmentStats.assigned})
                                </SelectItem>
                                <SelectItem value="unassigned">
                                    Unassigned ({filterStats.assignmentStats.unassigned})
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <Separator />

                    {/* Core Features */}
                    <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="core-only"
                                checked={filters.coreOnly}
                                onCheckedChange={(checked) => onFiltersChange({
                                    ...filters,
                                    coreOnly: !!checked,
                                })}
                            />
                            <Label htmlFor="core-only" className="text-sm font-medium">
                                Core Features Only
                            </Label>
                        </div>
                    </div>

                    <Separator />

                    {/* Categories */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Categories</Label>
                        <div className="space-y-2">
                            {availableCategories.map((category) => (
                                <div key={category} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`category-${category}`}
                                        checked={filters.categories.includes(category)}
                                        onCheckedChange={(checked) => handleCategoryChange(category, !!checked)}
                                    />
                                    <Label
                                        htmlFor={`category-${category}`}
                                        className={cn(
                                            'text-sm capitalize flex-1 cursor-pointer',
                                            getCategoryColor(category)
                                        )}
                                    >
                                        {category}
                                    </Label>
                                    <Badge variant="outline" className="text-xs">
                                        {filterStats.categories[category]}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator />

                    {/* Tiers */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Plan Tiers</Label>
                        <div className="space-y-2">
                            {availableTiers.map((tier) => (
                                <div key={tier} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`tier-${tier}`}
                                        checked={filters.tiers.includes(tier)}
                                        onCheckedChange={(checked) => handleTierChange(tier, !!checked)}
                                    />
                                    <Label
                                        htmlFor={`tier-${tier}`}
                                        className="text-sm flex-1 cursor-pointer"
                                    >
                                        Tier {tier}
                                    </Label>
                                    <Badge variant="outline" className="text-xs">
                                        {filterStats.tiers[tier]}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Active Filters Summary */}
                    {hasActiveFilters && (
                        <>
                            <Separator />
                            <div className="space-y-3">
                                <Label className="text-sm font-medium">Active Filters</Label>
                                <div className="flex flex-wrap gap-2">
                                    {filters.searchCriteria.query && (
                                        <Badge variant="secondary" className="text-xs">
                                            Search: "{filters.searchCriteria.query}"
                                        </Badge>
                                    )}
                                    {filters.categories.map((category) => (
                                        <Badge key={category} variant="secondary" className="text-xs">
                                            {category}
                                        </Badge>
                                    ))}
                                    {filters.tiers.map((tier) => (
                                        <Badge key={tier} variant="secondary" className="text-xs">
                                            Tier {tier}
                                        </Badge>
                                    ))}
                                    {filters.assignmentStatus !== 'all' && (
                                        <Badge variant="secondary" className="text-xs">
                                            {filters.assignmentStatus}
                                        </Badge>
                                    )}
                                    {filters.coreOnly && (
                                        <Badge variant="secondary" className="text-xs">
                                            Core Only
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </CardContent>

            {/* Save Preset Dialog */}
            <Dialog open={showSavePresetDialog} onOpenChange={setShowSavePresetDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Save Filter Preset</DialogTitle>
                        <DialogDescription>
                            Save your current filter settings as a preset for quick access later.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="preset-name">Preset Name</Label>
                            <Input
                                id="preset-name"
                                value={presetName}
                                onChange={(e) => setPresetName(e.target.value)}
                                placeholder="Enter preset name..."
                            />
                        </div>
                        <div>
                            <Label htmlFor="preset-description">Description (optional)</Label>
                            <Textarea
                                id="preset-description"
                                value={presetDescription}
                                onChange={(e) => setPresetDescription(e.target.value)}
                                placeholder="Enter preset description..."
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowSavePresetDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSavePreset} disabled={!presetName.trim()}>
                            Save Preset
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Search Settings Dialog */}
            <Dialog open={showSearchSettings} onOpenChange={setShowSearchSettings}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Search Settings</DialogTitle>
                        <DialogDescription>
                            Configure advanced search options and field weights.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-3">
                            <Label>Search Fields</Label>
                            {filters.searchCriteria.fields.map((field, index) => (
                                <div key={field.field} className="flex items-center space-x-3">
                                    <Checkbox
                                        checked={field.enabled}
                                        onCheckedChange={(checked) => {
                                            const newFields = [...filters.searchCriteria.fields];
                                            newFields[index] = { ...field, enabled: !!checked };
                                            updateSearchCriteria({ fields: newFields });
                                        }}
                                    />
                                    <Label className="flex-1 capitalize">{field.field}</Label>
                                    <div className="text-xs text-muted-foreground">
                                        Weight: {field.weight}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <Separator />

                        <div className="space-y-3">
                            <Label>Match Type</Label>
                            <Select
                                value={filters.searchCriteria.matchType}
                                onValueChange={(value) => updateSearchCriteria({
                                    matchType: value as any
                                })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="any">Any field matches</SelectItem>
                                    <SelectItem value="all">All fields match</SelectItem>
                                    <SelectItem value="exact">Exact match</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    checked={filters.searchCriteria.caseSensitive}
                                    onCheckedChange={(checked) => updateSearchCriteria({
                                        caseSensitive: !!checked
                                    })}
                                />
                                <Label>Case sensitive</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    checked={filters.searchCriteria.useRegex}
                                    onCheckedChange={(checked) => updateSearchCriteria({
                                        useRegex: !!checked
                                    })}
                                />
                                <Label>Use regular expressions</Label>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setShowSearchSettings(false)}>
                            Done
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}