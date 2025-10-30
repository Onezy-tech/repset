"use client";

import { SignedIn, SignedOut } from "@clerk/nextjs";
import { useEffect, useState } from "react";

interface ClientOnlyAuthProps {
    children: React.ReactNode;
    fallback?: React.ReactNode;
    type: "signedIn" | "signedOut";
}

export default function ClientOnlyAuth({
    children,
    fallback = null,
    type
}: ClientOnlyAuthProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <>{fallback}</>;
    }

    if (type === "signedIn") {
        return <SignedIn>{children}</SignedIn>;
    }

    return <SignedOut>{children}</SignedOut>;
}