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
        // Return a placeholder button that matches the expected structure
        return (
            <button
                className="text-gray-300 hover:text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium whitespace-nowrap cursor-pointer"
                disabled
                suppressHydrationWarning
            >
                Login
            </button>
        );
    }

    return (
        <SignInButton mode={mode}>
            {children}
        </SignInButton>
    );
}