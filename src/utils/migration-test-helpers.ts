// Utility functions for testing migration form persistence

export const testMigrationData = {
    title: 'Test Migration Request',
    previousSoftware: 'Mindbody',
    memberCount: '150',
    planCount: '5',
    urgency: 'medium' as const,
    dataDescription: 'Test data migration including members, plans, and payment history',
    additionalNotes: 'This is a test migration request for development purposes'
};

export const testUploadedFiles = [
    {
        id: 'test-file-1',
        file: new File(['test content'], 'members.csv', { type: 'text/csv' }),
        name: 'members.csv',
        size: 1024,
        type: 'text/csv',
        url: 'https://test-url.com/members.csv',
        status: 'uploaded' as const,
        description: 'Member data export'
    },
    {
        id: 'test-file-2',
        file: new File(['test content'], 'plans.json', { type: 'application/json' }),
        name: 'plans.json',
        size: 512,
        type: 'application/json',
        url: 'https://test-url.com/plans.json',
        status: 'uploaded' as const,
        description: 'Membership plans data'
    }
];

// Helper to clear all migration-related localStorage data
export const clearAllMigrationData = (gymId: string) => {
    if (typeof window === 'undefined') return;

    const keys = [
        `migration-state-${gymId}`,
        `migration-form-${gymId}`
    ];

    keys.forEach(key => {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            console.warn(`Failed to clear ${key}:`, error);
        }
    });
};

// Helper to simulate localStorage data for testing
export const setTestMigrationData = (gymId: string) => {
    if (typeof window === 'undefined') return;

    const migrationState = {
        currentStep: 2,
        migrationData: testMigrationData,
        uploadedFiles: testUploadedFiles,
        migrationRequestId: 'test-migration-id',
        lastSaved: new Date().toISOString()
    };

    const formData = testMigrationData;

    try {
        localStorage.setItem(`migration-state-${gymId}`, JSON.stringify(migrationState));
        localStorage.setItem(`migration-form-${gymId}`, JSON.stringify(formData));
    } catch (error) {
        console.warn('Failed to set test migration data:', error);
    }
};

// Helper to check if migration data exists in localStorage
export const hasMigrationData = (gymId: string): boolean => {
    if (typeof window === 'undefined') return false;

    try {
        const stateData = localStorage.getItem(`migration-state-${gymId}`);
        const formData = localStorage.getItem(`migration-form-${gymId}`);
        return !!(stateData || formData);
    } catch (error) {
        console.warn('Failed to check migration data:', error);
        return false;
    }
};
