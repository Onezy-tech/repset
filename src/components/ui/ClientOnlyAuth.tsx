"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

interface ClientOnlyAuthProps {
    children: (props: { isSignedIn: boolean; isLoaded: boolean }) => React.ReactNode;
    fallback?: React.ReactNode;
}

export default function ClientOnlyAuth({ children, fallback = null }: ClientOnlyAuthProps) {
    const [isMounted, setIsMounted] = useState(false);
    const { isSignedIn, isLoaded } = useUser();

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <div suppressHydrationWarning>{fallback}</div>;
    }

    return <>{children({ isSignedIn: !!isSignedIn, isLoaded })}</>;
}
