"use client";

import { cn } from "@/lib/utils";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

export interface BreadcrumbItem {
    label: string;
    href?: string;
    current?: boolean;
}

interface SubscriptionBreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export default function SubscriptionBreadcrumb({
    items,
    className,
}: SubscriptionBreadcrumbProps) {
    return (
        <nav
            aria-label="Breadcrumb navigation"
            className={cn("flex items-center space-x-1 text-sm", className)}
        >
            <ol className="flex items-center space-x-1">
                {/* Home link */}
                <li>
                    <Link
                        href="/"
                        className="flex items-center text-gray-400 hover:text-white transition-colors duration-200"
                        aria-label="Go to home"
                    >
                        <Home className="h-4 w-4" />
                    </Link>
                </li>

                {items.map((item, index) => (
                    <Fragment key={index}>
                        <li>
                            <ChevronRight className="h-4 w-4 text-gray-500" aria-hidden="true" />
                        </li>
                        <li>
                            {item.href && !item.current ? (
                                <Link
                                    href={item.href}
                                    className="text-gray-400 hover:text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900 rounded-sm px-1"
                                    aria-current={item.current ? "page" : undefined}
                                >
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    className={cn(
                                        "px-1",
                                        item.current
                                            ? "text-white font-medium"
                                            : "text-gray-400"
                                    )}
                                    aria-current={item.current ? "page" : undefined}
                                >
                                    {item.label}
                                </span>
                            )}
                        </li>
                    </Fragment>
                ))}
            </ol>
        </nav>
    );
}
