"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CreditCard, Zap } from "lucide-react";
import Link from "next/link";

interface SidebarSubscriptionAlertProps {
    gymId?: string;
    collapsed?: boolean;
}

export function SidebarSubscriptionAlert({ gymId, collapsed }: SidebarSubscriptionAlertProps) {
    const subscriptionStatus = useSubscriptionStatus();

    if (!subscriptionStatus.hasSubscription || 
        subscriptionStatus.urgencyLevel === "none" || 
        subscriptionStatus.urgencyLevel === "low") {
        return null;
    }

    const alertConfig = {
        high: {
            bgColor: "bg-gradient-to-r from-red-500/10 via-red-500/5 to-red-500/10 border-red-500/20",
            textColor: "text-red-400",
            icon: AlertTriangle,
            title: subscriptionStatus.isTrialExpired ? "Trial Expired" : "Trial Ending Soon",
            message: subscriptionStatus.isTrialExpired 
                ? "Reactivate to continue using all features"
                : `${subscriptionStatus.trialRemainingDays} day${subscriptionStatus.trialRemainingDays === 1 ? '' : 's'} left - Don't lose access!`,
            buttonText: subscriptionStatus.isTrialExpired ? "Reactivate" : "Continue Trial",
            buttonIcon: Zap,
            accentColor: "bg-red-500"
        },
        medium: {
            bgColor: "bg-gradient-to-r from-blue-500/8 via-blue-500/4 to-purple-500/8 border-blue-500/15",
            textColor: "text-blue-300",
            icon: Zap,
            title: "Continue Your Progress",
            message: `${subscriptionStatus.trialRemainingDays} days left in your trial`,
            buttonText: "Upgrade Now",
            buttonIcon: Zap,
            accentColor: "bg-gradient-to-r from-blue-500 to-purple-600"
        }
    };

    const config = alertConfig[subscriptionStatus.urgencyLevel as keyof typeof alertConfig];
    if (!config) return null;

    const Icon = config.icon;
    const ButtonIcon = config.buttonIcon;

    if (collapsed) {
        return (
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="mx-2 mb-4"
                >
                    <div className={cn(
                        "relative p-3 rounded-xl border backdrop-blur-sm",
                        config.bgColor,
                        subscriptionStatus.urgencyLevel === "high" 
                            ? "shadow-md shadow-red-500/10" 
                            : "shadow-sm shadow-blue-500/5"
                    )}>
                        <div className="flex items-center justify-center">
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center",
                                subscriptionStatus.urgencyLevel === "high" 
                                    ? "bg-red-500/15" 
                                    : "bg-blue-500/15"
                            )}>
                                <Icon className={cn("w-4 h-4", config.textColor)} />
                            </div>
                            {subscriptionStatus.urgencyLevel === "high" && (
                                <motion.div
                                    className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full"
                                    animate={{ scale: [1, 1.3, 1] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                />
                            )}
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        );
    }

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="mx-4 mb-4"
            >
                <div className={cn(
                    "relative p-4 rounded-xl border backdrop-blur-sm",
                    config.bgColor,
                    subscriptionStatus.urgencyLevel === "high" 
                        ? "shadow-lg shadow-red-500/10" 
                        : "shadow-md shadow-blue-500/5"
                )}>
                    {/* Urgent indicator */}
                    {subscriptionStatus.urgencyLevel === "high" && (
                        <motion.div
                            className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"
                            animate={{ scale: [1, 1.3, 1] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                        />
                    )}

                    <div className="flex items-start gap-3">
                        <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0",
                            subscriptionStatus.urgencyLevel === "high" 
                                ? "bg-red-500/15 border border-red-500/25" 
                                : "bg-blue-500/15 border border-blue-500/25"
                        )}>
                            <Icon className={cn("w-5 h-5", config.textColor)} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className={cn("font-semibold text-sm", config.textColor)}>
                                    {config.title}
                                </h4>
                                <Badge 
                                    variant={subscriptionStatus.badgeVariant || "secondary"}
                                    className="text-xs px-2 py-0.5 font-medium"
                                >
                                    {subscriptionStatus.badgeText}
                                </Badge>
                            </div>
                            <p className="text-xs text-gray-300 mb-3 leading-relaxed">
                                {config.message}
                            </p>
                            <Button
                                asChild
                                size="sm"
                                className={cn(
                                    "w-full h-9 text-xs font-medium rounded-lg transition-all duration-200 shadow-sm",
                                    subscriptionStatus.urgencyLevel === "high" 
                                        ? "bg-red-600 hover:bg-red-700 hover:shadow-red-500/25" 
                                        : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 hover:shadow-blue-500/25"
                                )}
                            >
                                <Link href={gymId ? `/${gymId}/admin/subscription/dashboard` : "/subscription/dashboard"} className="flex items-center justify-center">
                                    <ButtonIcon className="w-4 h-4 mr-2" />
                                    {config.buttonText}
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
