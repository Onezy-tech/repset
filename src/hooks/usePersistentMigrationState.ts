import { MigrationData, UploadedFile } from '@/types/migration';
import { useEffect, useRef, useState } from 'react';

interface MigrationState {
    currentStep: number;
    migrationData: MigrationData | null;
    uploadedFiles: UploadedFile[];
    migrationRequestId: string;
    lastSaved: string | null;
}

const DEFAULT_STATE: MigrationState = {
    currentStep: 1,
    migrationData: null,
    uploadedFiles: [],
    migrationRequestId: '',
    lastSaved: null,
};

export function usePersistentMigrationState(gymId: string) {
    const storageKey = `migration-state-${gymId}`;
    const autoSaveTimeoutRef = useRef<NodeJS.Timeout>();

    // Initialize state from localStorage or default
    const [state, setState] = useState<MigrationState>(() => {
        if (typeof window === 'undefined') return DEFAULT_STATE;

        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                const parsedState = JSON.parse(saved);
                // Validate the saved state structure
                if (parsedState && typeof parsedState === 'object') {
                    return {
                        ...DEFAULT_STATE,
                        ...parsedState,
                        lastSaved: parsedState.lastSaved || null,
                    };
                }
            }
        } catch (error) {
            console.warn('Failed to restore migration state:', error);
        }

        return DEFAULT_STATE;
    });

    // Auto-save to localStorage with debouncing
    const saveToStorage = (newState: MigrationState) => {
        if (typeof window === 'undefined') return;

        // Clear existing timeout
        if (autoSaveTimeoutRef.current) {
            clearTimeout(autoSaveTimeoutRef.current);
        }

        // Set new timeout for auto-save
        autoSaveTimeoutRef.current = setTimeout(() => {
            try {
                const stateToSave = {
                    ...newState,
                    lastSaved: new Date().toISOString(),
                };
                localStorage.setItem(storageKey, JSON.stringify(stateToSave));
            } catch (error) {
                console.warn('Failed to save migration state:', error);
            }
        }, 1000); // 1 second debounce
    };

    // Update state and trigger auto-save
    const updateState = (updates: Partial<MigrationState>) => {
        setState(prevState => {
            const newState = { ...prevState, ...updates };
            saveToStorage(newState);
            return newState;
        });
    };

    // Individual state setters
    const setCurrentStep = (step: number) => {
        updateState({ currentStep: step });
    };

    const setMigrationData = (data: MigrationData | null) => {
        updateState({ migrationData: data });
    };

    const setUploadedFiles = (files: UploadedFile[]) => {
        updateState({ uploadedFiles: files });
    };

    const setMigrationRequestId = (id: string) => {
        updateState({ migrationRequestId: id });
    };

    // Clear all saved state (call on successful completion)
    const clearState = () => {
        if (typeof window === 'undefined') return;

        try {
            localStorage.removeItem(storageKey);
            setState(DEFAULT_STATE);
        } catch (error) {
            console.warn('Failed to clear migration state:', error);
        }
    };

    // Check if there's saved state
    const hasSavedState = () => {
        return state.lastSaved !== null && (
            state.currentStep > 1 ||
            state.migrationData !== null ||
            state.uploadedFiles.length > 0 ||
            state.migrationRequestId !== ''
        );
    };

    // Get formatted last saved time
    const getLastSavedTime = () => {
        if (!state.lastSaved) return null;

        try {
            const date = new Date(state.lastSaved);
            return date.toLocaleString();
        } catch {
            return null;
        }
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
        // State values
        currentStep: state.currentStep,
        migrationData: state.migrationData,
        uploadedFiles: state.uploadedFiles,
        migrationRequestId: state.migrationRequestId,
        lastSaved: state.lastSaved,

        // State setters
        setCurrentStep,
        setMigrationData,
        setUploadedFiles,
        setMigrationRequestId,

        // Utility functions
        clearState,
        hasSavedState,
        getLastSavedTime,

        // Direct state update for complex operations
        updateState,
    };
}
