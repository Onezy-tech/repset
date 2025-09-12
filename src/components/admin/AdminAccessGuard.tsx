"use client";

import { api } from "@/trpc";
import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface AdminAccessGuardProps {
    gymId: string;
    children: React.ReactNode;
    fallback?: React.ReactNode;
}

export function AdminAccessGuard({
    gymId,
    children,
    fallback
}: AdminAccessGuardProps) {
    const { user, isLoaded } = useUser();
    const router = useRouter();

    // Get user's platform role and gym role
    const { data: userProfile, isLoading: isLoadingProfile } = api.user.me.useQuery(
        undefined,
        { enabled: !!user }
    );

    // Check if user has admin access to this gym
    const { data: gymRole, isLoading: isLoadingGymRole } = api.gym.getUserRole.useQuery(
        { gymId },
        { enabled: !!user && !!gymId }
    );

    const isLoading = !isLoaded || isLoadingProfile || isLoadingGymRole;

    useEffect(() => {
        if (!isLoading && user) {
            const hasAdminAccess =
                // Platform ADMIN or SUPERADMIN role
                (userProfile?.platformRoles === 'ADMIN' || userProfile?.platformRoles === 'SUPERADMIN') ||
                // OR gym-level ADMIN role
                (gymRole?.role === 'ADMIN');

            if (!hasAdminAccess) {
                // Redirect to appropriate dashboard based on their actual role
                if (gymRole?.role === 'STAFF') {
                    router.push(`/${gymId}/staff/dashboard`);
                } else if (gymRole?.role === 'MEMBER') {
                    router.push(`/${gymId}/member/me/dashboard`);
                } else {
                    // No access to this gym at all
                    router.push('/');
                }
            }
        }
    }, [isLoading, user, userProfile, gymRole, gymId, router]);

    // Show loading state
    if (isLoading) {
        return (
            fallback || (
                <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                    <div className="text-center">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                        <p className="text-gray-600">Checking admin access...</p>
                    </div>
                </div>
            )
        );
    }

    // If not authenticated, don't render anything (Clerk will handle auth)
    if (!user) {
        return null;
    }

    // Check admin access
    const hasAdminAccess =
        // Platform ADMIN or SUPERADMIN role
        (userProfile?.platformRoles === 'ADMIN' || userProfile?.platformRoles === 'SUPERADMIN') ||
        // OR gym-level ADMIN role
        (gymRole?.role === 'ADMIN');

    if (!hasAdminAccess) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                    <p className="text-gray-600">Redirecting...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}