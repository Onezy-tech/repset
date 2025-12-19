import { api } from "@/trpc/provider";
import { useState } from "react";

/**
 * Simple test hook to verify tRPC client is working correctly
 */
export function useTRPCTest() {
    const [testResult] = useState<{
        clientAvailable: boolean;
        utilsAvailable: boolean;
        error?: string;
    }>(() => {
        try {
            // Test if api object exists
            if (!api) {
                return {
                    clientAvailable: false,
                    utilsAvailable: false,
                    error: 'api object is not available'
                };
            }

            // Test if useUtils is available by checking if the method exists
            const hasUseUtils = typeof api.useUtils === 'function';

            return {
                clientAvailable: true,
                utilsAvailable: hasUseUtils,
                error: hasUseUtils ? undefined : 'useUtils method not available'
            };
        } catch (error) {
            return {
                clientAvailable: false,
                utilsAvailable: false,
                error: `General error: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    });

    // Try to call useUtils at the top level (following Rules of Hooks)
    let utils = null;
    let utilsError = null;

    try {
        if (api && typeof api.useUtils === 'function') {
            utils = api.useUtils();
        }
    } catch (error) {
        utilsError = error instanceof Error ? error.message : String(error);
    }

    return {
        ...testResult,
        utilsAvailable: !!utils && !utilsError,
        error: utilsError || testResult.error
    };
}
