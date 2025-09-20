import { getUserByClerkId } from "@/lib/auth";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import React from "react";

export default async function SubscriptionLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { userId } = await auth();

    // Check if user is authenticated
    if (!userId) {
        redirect("/sign-in");
    }

    // Get user data from database
    const user = await getUserByClerkId(userId);

    // Check if user exists and has platform admin role
    if (!user || user.platformRoles !== "ADMIN") {
        // Redirect non-admin users to home page
        redirect("/");
    }

    return <>{children}</>;
}