'use client';

import { useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * QR Check-In Redirect Handler
 * 
 * This component handles automatic redirection to QR check-in page
 * after user signs in. It checks sessionStorage for a stored check-in URL
 * and redirects the user back to complete their check-in.
 * 
 * Usage: Add this component to your layout or redirect page
 */
export function QRCheckInRedirectHandler() {
    const { isLoaded, isSignedIn } = useAuth();
    const router = useRouter();

    useEffect(() => {
        // Only run on client-side after auth is loaded
        if (typeof window === 'undefined' || !isLoaded) {
            return;
        }

        // Check if user just signed in and has a pending QR check-in
        if (isSignedIn) {
            const storedRedirect = sessionStorage.getItem('qr_checkin_redirect');

            if (storedRedirect) {
                // Clear the stored redirect
                sessionStorage.removeItem('qr_checkin_redirect');

                // Small delay to ensure auth state is fully propagated
                setTimeout(() => {
                    // Redirect to the stored check-in URL
                    router.push(storedRedirect);
                }, 100);
            }
        }
    }, [isLoaded, isSignedIn, router]);

    // This component doesn't render anything
    return null;
}
