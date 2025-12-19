'use client';

import { initializeClientErrorHandling } from '@/lib/errors/client-init';
import { useEffect } from 'react';

/**
 * Provider component that initializes client-side error handling
 * Should be mounted once at the root of the application
 */
export function ErrorHandlingProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        // Initialize error handling on the client side
        initializeClientErrorHandling();
    }, []);

    return <>{children}</>;
}
