import { AdminAccessGuard } from "@/components/admin/AdminAccessGuard";
import { SocketNotificationsWrapper } from "@/components/admin/SocketNotificationsWrapper";
import { SocketProvider } from "@/contexts/SocketContext";
import React from "react";

export default async function AdminLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ gymId: string }>;
}) {
    const { gymId } = await params;

    return (
        <AdminAccessGuard gymId={gymId}>
            <SocketProvider gymId={gymId}>
                <SocketNotificationsWrapper />
                {children}
            </SocketProvider>
        </AdminAccessGuard>
    );
}
