'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Keyboard, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface KeyboardShortcut {
    key: string;
    description: string;
    category: 'navigation' | 'selection' | 'actions' | 'bulk';
}

interface KeyboardShortcutsHelpProps {
    isOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
}

const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
    // Navigation
    { key: '↑ / ↓', description: 'Navigate up/down through items', category: 'navigation' },
    { key: '← / →', description: 'Switch between features and plans', category: 'navigation' },
    { key: 'Home', description: 'Go to first item', category: 'navigation' },
    { key: 'End', description: 'Go to last item', category: 'navigation' },
    { key: 'Page Up', description: 'Navigate up by 10 items', category: 'navigation' },
    { key: 'Page Down', description: 'Navigate down by 10 items', category: 'navigation' },
    { key: 'Tab', description: 'Move to next interactive element', category: 'navigation' },
    { key: 'Shift + Tab', description: 'Move to previous interactive element', category: 'navigation' },
    { key: 'Escape', description: 'Clear navigation focus', category: 'navigation' },

    // Selection
    { key: 'Space', description: 'Select/deselect current feature', category: 'selection' },
    { key: 'Ctrl + A', description: 'Select all visible features', category: 'selection' },
    { key: 'Ctrl + D', description: 'Deselect all features', category: 'selection' },

    // Actions
    { key: 'Enter', description: 'Edit current feature', category: 'actions' },
    { key: 'Shift + Enter', description: 'Assign feature to first available plan', category: 'actions' },
    { key: 'E', description: 'Edit current feature', category: 'actions' },
    { key: 'Delete', description: 'Remove feature from current plan', category: 'actions' },

    // Bulk Operations
    { key: 'Ctrl + Shift + A', description: 'Bulk assign selected features', category: 'bulk' },
    { key: 'Ctrl + Shift + R', description: 'Bulk remove selected features', category: 'bulk' },
    { key: 'Ctrl + Shift + M', description: 'Bulk move selected features', category: 'bulk' },
];

const CATEGORY_LABELS = {
    navigation: 'Navigation',
    selection: 'Selection',
    actions: 'Actions',
    bulk: 'Bulk Operations',
};

const CATEGORY_COLORS = {
    navigation: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    selection: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    actions: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    bulk: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
};

export function KeyboardShortcutsHelp({
    isOpen = false,
    onOpenChange,
    className,
}: KeyboardShortcutsHelpProps) {
    const [internalOpen, setInternalOpen] = useState(isOpen);

    // Sync internal state with prop
    useEffect(() => {
        setInternalOpen(isOpen);
    }, [isOpen]);

    const handleOpenChange = useCallback((open: boolean) => {
        setInternalOpen(open);
        onOpenChange?.(open);
    }, [onOpenChange]);

    // Group shortcuts by category
    const groupedShortcuts = KEYBOARD_SHORTCUTS.reduce((acc, shortcut) => {
        if (!acc[shortcut.category]) {
            acc[shortcut.category] = [];
        }
        acc[shortcut.category]!.push(shortcut);
        return acc;
    }, {} as Record<string, KeyboardShortcut[]>);

    // Handle keyboard shortcut to open help (Ctrl + ?)
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.ctrlKey && event.key === '?') {
                event.preventDefault();
                handleOpenChange(true);
            }
            // Also handle F1 key
            if (event.key === 'F1') {
                event.preventDefault();
                handleOpenChange(true);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleOpenChange]);

    const ShortcutKey = ({ keyString }: { keyString: string }) => (
        <div className="flex items-center gap-1">
            {keyString.split(' + ').map((key, index, array) => (
                <div key={index} className="flex items-center gap-1">
                    <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg dark:bg-gray-600 dark:text-gray-100 dark:border-gray-500">
                        {key}
                    </kbd>
                    {index < array.length - 1 && (
                        <span className="text-xs text-muted-foreground">+</span>
                    )}
                </div>
            ))}
        </div>
    );

    return (
        <Dialog open={internalOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className={cn('gap-2', className)}
                    aria-label="Show keyboard shortcuts help"
                >
                    <Keyboard className="h-4 w-4" />
                    <span className="hidden sm:inline">Shortcuts</span>
                </Button>
            </DialogTrigger>

            <DialogContent
                className="max-w-4xl max-h-[80vh] overflow-y-auto"
                aria-describedby="keyboard-shortcuts-description"
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Keyboard className="h-5 w-5" />
                        Keyboard Shortcuts
                    </DialogTitle>
                </DialogHeader>

                <div id="keyboard-shortcuts-description" className="text-sm text-muted-foreground mb-4">
                    Use these keyboard shortcuts to navigate and interact with the feature management interface efficiently.
                    Press <kbd className="px-1 py-0.5 text-xs bg-gray-100 rounded">Ctrl + ?</kbd> or <kbd className="px-1 py-0.5 text-xs bg-gray-100 rounded">F1</kbd> to open this help dialog.
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {Object.entries(groupedShortcuts).map(([category, shortcuts]) => (
                        <Card key={category} className="h-fit">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Badge
                                        variant="secondary"
                                        className={cn('text-xs', CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS])}
                                    >
                                        {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]}
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {shortcuts.map((shortcut, index) => (
                                    <div key={index} className="flex items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-foreground truncate">
                                                {shortcut.description}
                                            </p>
                                        </div>
                                        <ShortcutKey keyString={shortcut.key} />
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Separator className="my-4" />

                <div className="space-y-4">
                    <h3 className="text-sm font-semibold">Accessibility Features</h3>
                    <div className="grid gap-3 text-sm text-muted-foreground">
                        <div className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                            <p>
                                <strong>Screen Reader Support:</strong> All features are announced to screen readers with detailed descriptions.
                            </p>
                        </div>
                        <div className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                            <p>
                                <strong>High Contrast Mode:</strong> Interface automatically adapts to system high contrast settings.
                            </p>
                        </div>
                        <div className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                            <p>
                                <strong>Reduced Motion:</strong> Animations are disabled when system prefers reduced motion.
                            </p>
                        </div>
                        <div className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                            <p>
                                <strong>Focus Management:</strong> Clear focus indicators and logical tab order throughout the interface.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                    <div className="text-xs text-muted-foreground">
                        Press <kbd className="px-1 py-0.5 bg-gray-100 rounded">Escape</kbd> to close this dialog
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenChange(false)}
                        className="gap-2"
                    >
                        <X className="h-4 w-4" />
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// Hook for managing keyboard shortcuts help
export function useKeyboardShortcutsHelp() {
    const [isOpen, setIsOpen] = useState(false);

    const openHelp = useCallback(() => setIsOpen(true), []);
    const closeHelp = useCallback(() => setIsOpen(false), []);
    const toggleHelp = useCallback(() => setIsOpen(prev => !prev), []);

    // Listen for help keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // Ctrl + ? or F1 to open help
            if ((event.ctrlKey && event.key === '?') || event.key === 'F1') {
                event.preventDefault();
                openHelp();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [openHelp]);

    return {
        isOpen,
        openHelp,
        closeHelp,
        toggleHelp,
        setIsOpen,
    };
}