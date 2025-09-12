import { AdminAccessGuard } from "@/components/admin/AdminAccessGuard";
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
            {children}
        </AdminAccessGuard>
    );
}