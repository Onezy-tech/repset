'use client';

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
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AdvancedFeatureFilters, SearchCriteria, SearchField } from '@/types/dragDrop';
import { Search, Settings } from 'lucide-react';
import { useCallback, useState } from 'react';

export interface AdvancedSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    filters: AdvancedFeatureFilters;
    onFiltersChange: (filters: AdvancedFeatureFilters) => void;
    onApply: () => void;
    onReset: () => void;
}

const DEFAULT_SEARCH_FIELDS: SearchField[] = [
    { field: 'name', weight: 1.0, enabled: true },
    { field: 'description', weight: 0.8, enabled: true },
    { field: 'code', weight: 0.9, enabled: true },
    { field: 'category', weight: 0.7, enabled: true },
    { field: 'metadata', weight: 0.5, enabled: false },
];

export function AdvancedSearchModal({
    isOpen,
    onClose,
    filters,
    onFiltersChange,
    onApply,
    onReset,
}: AdvancedSearchModalProps) {
    const [localFilters, setLocalFilters] = useState<AdvancedFeatureFilters>(filters);

    // Update search criteria
    const updateSearchCriteria = useCallback((updates: Partial<SearchCriteria>) => {
        setLocalFilters(prev => ({
            ...prev,
            searchCriteria: {
                ...prev.searchCriteria,
                ...updates,
            },
        }));
    }, []);

    // Update search field
    const updateSearchField = useCallback((fieldName: string, updates: Partial<SearchField>) => {
        setLocalFilters(prev => ({
            ...prev,
            searchCriteria: {
                ...prev.searchCriteria,
                fields: prev.searchCriteria.fields.map(field =>
                    field.field === fieldName ? { ...field, ...updates } : field
                ),
            },
        }));
    }, []);

    // Handle apply
    const handleApply = useCallback(() => {
        onFiltersChange(localFilters);
        onApply();
        onClose();
    }, [localFilters, onFiltersChange, onApply, onClose]);

    // Handle reset
    const handleReset = useCallback(() => {
        const resetFilters: AdvancedFeatureFilters = {
            categories: [],
            tiers: [],
            assignmentStatus: 'all',
            coreOnly: false,
            searchCriteria: {
                query: '',
                fields: DEFAULT_SEARCH_FIELDS,
                matchType: 'any',
                caseSensitive: false,
                useRegex: false,
            },
        };
        setLocalFilters(resetFilters);
        onFiltersChange(resetFilters);
        onReset();
    }, [onFiltersChange, onReset]);

    // Get field display name
    const getFieldDisplayName = (field: string) => {
        const names = {
            name: 'Feature Name',
            description: 'Description',
            code: 'Feature Code',
            category: 'Category',
            metadata: 'Metadata',
        };
        return names[field as keyof typeof names] || field;
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Search className="h-5 w-5" />
                        Advanced Search & Filters
                    </DialogTitle>
                    <DialogDescription>
                        Configure advanced search criteria and filters for feature discovery
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-1">
                        {/* Search Configuration */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Search className="h-4 w-4" />
                                    Search Configuration
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Search Query */}
                                <div className="space-y-2">
                                    <Label>Search Query</Label>
                                    <Textarea
                                        placeholder="Enter search terms..."
                                        value={localFilters.searchCriteria.query}
                                        onChange={(e) => updateSearchCriteria({ query: e.target.value })}
                                        rows={3}
                                    />
                                </div>

                                {/* Match Type */}
                                <div className="space-y-2">
                                    <Label>Match Type</Label>
                                    <Select
                                        value={localFilters.searchCriteria.matchType}
                                        onValueChange={(value) => updateSearchCriteria({ matchType: value as any })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">Match Any Terms</SelectItem>
                                            <SelectItem value="all">Match All Terms</SelectItem>
                                            <SelectItem value="exact">Exact Match</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Search Options */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="case-sensitive">Case Sensitive</Label>
                                        <Switch
                                            id="case-sensitive"
                                            checked={localFilters.searchCriteria.caseSensitive}
                                            onCheckedChange={(checked) => updateSearchCriteria({ caseSensitive: checked })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="use-regex">Use Regular Expressions</Label>
                                        <Switch
                                            id="use-regex"
                                            checked={localFilters.searchCriteria.useRegex}
                                            onCheckedChange={(checked) => updateSearchCriteria({ useRegex: checked })}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Search Fields */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Settings className="h-4 w-4" />
                                    Search Fields
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {localFilters.searchCriteria.fields.map((field) => (
                                    <div key={field.field} className="space-y-3 p-3 border rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <Label className="font-medium">
                                                {getFieldDisplayName(field.field)}
                                            </Label>
                                            <Switch
                                                checked={field.enabled}
                                                onCheckedChange={(checked) =>
                                                    updateSearchField(field.field, { enabled: checked })
                                                }
                                            />
                                        </div>

                                        {field.enabled && (
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span>Weight: {field.weight.toFixed(1)}</span>
                                                    <Badge variant="outline" className="text-xs">
                                                        {field.weight >= 0.8 ? 'High' :
                                                            field.weight >= 0.6 ? 'Medium' : 'Low'}
                                                    </Badge>
                                                </div>
                                                <Slider
                                                    value={[field.weight]}
                                                    onValueChange={([value]) =>
                                                        updateSearchField(field.field, { weight: value })
                                                    }
                                                    min={0.1}
                                                    max={1.0}
                                                    step={0.1}
                                                    className="w-full"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* Basic Filters */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Basic Filters</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Assignment Status */}
                                <div className="space-y-2">
                                    <Label>Assignment Status</Label>
                                    <Select
                                        value={localFilters.assignmentStatus}
                                        onValueChange={(value) =>
                                            setLocalFilters(prev => ({ ...prev, assignmentStatus: value as any }))
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Features</SelectItem>
                                            <SelectItem value="assigned">Assigned Only</SelectItem>
                                            <SelectItem value="unassigned">Unassigned Only</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Core Features Only */}
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="core-only">Core Features Only</Label>
                                    <Switch
                                        id="core-only"
                                        checked={localFilters.coreOnly}
                                        onCheckedChange={(checked) =>
                                            setLocalFilters(prev => ({ ...prev, coreOnly: checked }))
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Categories and Tiers */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Categories & Tiers</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Categories */}
                                <div className="space-y-2">
                                    <Label>Categories</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {['core', 'analytics', 'staff', 'communication', 'advanced', 'support'].map((category) => (
                                            <div key={category} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`category-${category}`}
                                                    checked={localFilters.categories.includes(category)}
                                                    onCheckedChange={(checked) => {
                                                        const newCategories = checked
                                                            ? [...localFilters.categories, category]
                                                            : localFilters.categories.filter(c => c !== category);
                                                        setLocalFilters(prev => ({ ...prev, categories: newCategories }));
                                                    }}
                                                />
                                                <Label htmlFor={`category-${category}`} className="text-sm capitalize">
                                                    {category}
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <Separator />

                                {/* Tiers */}
                                <div className="space-y-2">
                                    <Label>Plan Tiers</Label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[1, 2, 3, 4, 5].map((tier) => (
                                            <div key={tier} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`tier-${tier}`}
                                                    checked={localFilters.tiers.includes(tier)}
                                                    onCheckedChange={(checked) => {
                                                        const newTiers = checked
                                                            ? [...localFilters.tiers, tier]
                                                            : localFilters.tiers.filter(t => t !== tier);
                                                        setLocalFilters(prev => ({ ...prev, tiers: newTiers }));
                                                    }}
                                                />
                                                <Label htmlFor={`tier-${tier}`} className="text-sm">
                                                    Tier {tier}
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <DialogFooter className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={handleReset}>
                            Reset All
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={handleApply}>
                            Apply Filters
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}