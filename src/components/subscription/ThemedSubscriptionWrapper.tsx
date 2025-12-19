"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React from "react";
import SubscriptionBreadcrumb, { BreadcrumbItem } from "../ui/SubscriptionBreadcrumb";

interface ThemedSubscriptionWrapperProps {
    children: React.ReactNode;
    title: string;
    description?: string;
    breadcrumbs?: BreadcrumbItem[];
    className?: string;
    headerActions?: React.ReactNode;
}

export default function ThemedSubscriptionWrapper({
    children,
    title,
    description,
    breadcrumbs = [],
    className,
    headerActions,
}: ThemedSubscriptionWrapperProps) {
    return (
        <div className={cn("space-y-6 sm:space-y-8", className)}>
            {/* Breadcrumb Navigation */}
            {breadcrumbs.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <SubscriptionBreadcrumb items={breadcrumbs} />
                </motion.div>
            )}

            {/* Header Section */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
                <div className="flex-1">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-2">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-gray-400 text-sm sm:text-base">
                            {description}
                        </p>
                    )}
                </div>

                {/* Header Actions */}
                {headerActions && (
                    <div className="flex gap-3 flex-shrink-0">
                        {headerActions}
                    </div>
                )}
            </motion.div>

            {/* Main Content Area */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="space-y-6 sm:space-y-8"
            >
                {children}
            </motion.div>
        </div>
    );
}
