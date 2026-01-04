"use client";

import { useEffect } from "react";

export default function RedirectTemplate({
    children,
}: {
    children: React.ReactNode;
}) {
    useEffect(() => {
        // Prevent any layout shift by ensuring body doesn't scroll
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = "";
        };
    }, []);

    return <>{children}</>;
}
