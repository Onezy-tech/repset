"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface ClientOnlyMotionProps {
    children: React.ReactNode;
    as?: keyof typeof motion;
    className?: string;
    initial?: any;
    animate?: any;
    transition?: any;
    style?: React.CSSProperties;
    [key: string]: any;
}

export default function ClientOnlyMotion({
    children,
    as = "div",
    className,
    initial,
    animate,
    transition,
    style,
    ...props
}: ClientOnlyMotionProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const MotionComponent = motion[as] as any;

    if (!isMounted) {
        // Return a static element during SSR
        const StaticComponent = as as keyof JSX.IntrinsicElements;
        return (
            <StaticComponent
                className={className}
                style={style}
                suppressHydrationWarning
                {...props}
            >
                {children}
            </StaticComponent>
        );
    }

    return (
        <MotionComponent
            className={className}
            initial={initial}
            animate={animate}
            transition={transition}
            style={style}
            {...props}
        >
            {children}
        </MotionComponent>
    );
}
