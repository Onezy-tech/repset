import { AdminAccessGuard } from "@/components/admin/AdminAccessGuard";
import { SocketNotificationsWrapper } from "@/components/admin/SocketNotificationsWrapper";
import QueueStatusWidget from "@/components/admin/whatsapp/QueueStatusWidget";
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
                <QueueStatusWidget />
                {children}
            </SocketProvider>
        </AdminAccessGuard>
    );
}
