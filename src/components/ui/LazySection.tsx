"use client";

import ClientOnlyMotion from "@/components/ui/ClientOnlyMotion";
import { useInView } from "framer-motion";
import { ReactNode, Suspense, useRef } from "react";

interface LazySectionProps {
    children: ReactNode;
    className?: string;
    threshold?: number;
    margin?: string;
    fallback?: ReactNode;
}

export default function LazySection({
    children,
    className = "",
    threshold = 0.1,
    margin = "-100px",
    fallback = (
        <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
        </div>
    ),
}: LazySectionProps) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: margin as any, amount: threshold });

    return (
        <div ref={ref} className={className}>
            {isInView ? (
                <Suspense fallback={fallback}>
                    <ClientOnlyMotion
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        {children}
                    </ClientOnlyMotion>
                </Suspense>
            ) : (
                <div className="min-h-[400px] flex items-center justify-center">
                    {fallback}
                </div>
            )}
        </div>
    );
}
