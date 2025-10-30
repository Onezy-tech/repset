"use client";

import { SignInButton } from "@clerk/nextjs";
import { useEffect, useState } from "react";

interface ClientOnlySignInButtonProps {
    children: React.ReactNode;
    mode?: "modal" | "redirect";
}

export default function ClientOnlySignInButton({
    children,
    mode = "modal"
}: ClientOnlySignInButtonProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        // Return a placeholder that matches the client-side structure
        return <div suppressHydrationWarning>{children}</div>;
    }

    return (
        <SignInButton mode={mode}>
            {children}
        </SignInButton>
    );
}