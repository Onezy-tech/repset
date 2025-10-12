"use client"

import { useCallback, useState } from 'react';

export interface UseKeyboardShortcutsHelpReturn {
    isOpen: boolean;
    toggleHelp: () => void;
    openHelp: () => void;
    closeHelp: () => void;
}

export function useKeyboardShortcutsHelp(): UseKeyboardShortcutsHelpReturn {
    const [isOpen, setIsOpen] = useState(false);

    const toggleHelp = useCallback(() => {
        setIsOpen(prev => !prev);
    }, []);

    const openHelp = useCallback(() => {
        setIsOpen(true);
    }, []);

    const closeHelp = useCallback(() => {
        setIsOpen(false);
    }, []);

    return {
        isOpen,
        toggleHelp,
        openHelp,
        closeHelp,
    };
}