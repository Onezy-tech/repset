import { useEffect, useRef, useState } from 'react';

export function usePersistentFormData<T extends Record<string, any>>(
    storageKey: string,
    initialData: T,
    autoSaveDelay: number = 1000
) {
    const [formData, setFormData] = useState<T>(() => {
        if (typeof window === 'undefined') return initialData;

        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                const parsedData = JSON.parse(saved);
                // Merge with initial data to ensure all required fields exist
                return { ...initialData, ...parsedData };
            }
        } catch (error) {
            console.warn(`Failed to restore form data for ${storageKey}:`, error);
        }

        return initialData;
    });

    const autoSaveTimeoutRef = useRef<NodeJS.Timeout>();

    // Auto-save to localStorage with debouncing
    const saveToStorage = (data: T) => {
        if (typeof window === 'undefined') return;

        // Clear existing timeout
        if (autoSaveTimeoutRef.current) {
            clearTimeout(autoSaveTimeoutRef.current);
        }

        // Set new timeout for auto-save
        autoSaveTimeoutRef.current = setTimeout(() => {
            try {
                localStorage.setItem(storageKey, JSON.stringify(data));
            } catch (error) {
                console.warn(`Failed to save form data for ${storageKey}:`, error);
            }
        }, autoSaveDelay);
    };

    // Update form data and trigger auto-save
    const updateFormData = (updates: Partial<T> | ((prev: T) => T)) => {
        setFormData(prevData => {
            const newData = typeof updates === 'function'
                ? updates(prevData)
                : { ...prevData, ...updates };

            saveToStorage(newData);
            return newData;
        });
    };

    // Update a specific field
    const updateField = <K extends keyof T>(field: K, value: T[K]) => {
        updateFormData(prev => ({ ...prev, [field]: value }));
    };

    // Clear saved form data
    const clearFormData = () => {
        if (typeof window === 'undefined') return;

        try {
            localStorage.removeItem(storageKey);
            setFormData(initialData);
        } catch (error) {
            console.warn(`Failed to clear form data for ${storageKey}:`, error);
        }
    };

    // Check if form has any data different from initial
    const hasUnsavedChanges = () => {
        return JSON.stringify(formData) !== JSON.stringify(initialData);
    };

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (autoSaveTimeoutRef.current) {
                clearTimeout(autoSaveTimeoutRef.current);
            }
        };
    }, []);

    return {
        formData,
        updateFormData,
        updateField,
        clearFormData,
        hasUnsavedChanges,
    };
}
