"use client";

import { SignInButton } from "@clerk/nextjs";

interface ClientOnlySignInButtonProps {
    children: React.ReactNode;
}

export default function ClientOnlySignInButton({
    children,
}: ClientOnlySignInButtonProps) {

    return (
        <SignInButton>
            {children}
        </SignInButton>
    );
}
