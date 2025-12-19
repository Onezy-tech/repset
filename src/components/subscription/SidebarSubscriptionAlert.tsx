"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Crown, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarSubscriptionAlertProps {
    gymId?: string;
    collapsed?: boolean;
}

export function SidebarSubscriptionAlert({ gymId, collapsed }: SidebarSubscriptionAlertProps) {
    const pathname = usePathname();

    // Determine if this is a superadmin route
    const isSuperAdmin = pathname?.startsWith('/superadmin');

    // Always call hooks first, then do conditional logic
    const subscriptionStatus = useSubscriptionStatus({
        enabled: !isSuperAdmin
    });

    // Don't show subscription alerts for superadmin users
    if (isSuperAdmin) {
        return null;
    }

    if (!subscriptionStatus.hasSubscription ||
        subscriptionStatus.urgencyLevel === "none" ||
        subscriptionStatus.urgencyLevel === "low") {
        return null;
    }

    const alertConfig = {
        high: {
            bgColor: "bg-gradient-to-br from-slate-800/90 via-slate-800/80 to-slate-900/90 border-slate-700/50",
            accentColor: "bg-gradient-to-r from-amber-500 to-orange-500",
            textColor: "text-slate-200",
            subTextColor: "text-slate-400",
            icon: Crown,
            iconColor: "text-amber-400",
            title: subscriptionStatus.isTrialExpired ? "Trial Complete" : "Trial Ending",
            subtitle: subscriptionStatus.isTrialExpired
                ? "Ready to unlock full access?"
                : `${subscriptionStatus.trialRemainingDays} day${subscriptionStatus.trialRemainingDays === 1 ? '' : 's'} remaining`,
            buttonText: subscriptionStatus.isTrialExpired ? "Unlock Pro" : "Upgrade",
            buttonIcon: Crown,
            showSparkles: true
        },
        medium: {
            bgColor: "bg-gradient-to-br from-blue-900/20 via-blue-900/10 to-purple-900/20 border-blue-500/20",
            accentColor: "bg-gradient-to-r from-blue-500 to-purple-600",
            textColor: "text-blue-100",
            subTextColor: "text-blue-300",
            icon: Sparkles,
            iconColor: "text-blue-400",
            title: "Loving the trial?",
            subtitle: `${subscriptionStatus.trialRemainingDays} days left to upgrade`,
            buttonText: "Continue with Pro",
            buttonIcon: Zap,
            showSparkles: false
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
                        "relative p-3 rounded-xl border backdrop-blur-md",
                        config.bgColor,
                        "shadow-lg"
                    )}>
                        <div className="flex items-center justify-center relative">
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center relative",
                                subscriptionStatus.urgencyLevel === "high"
                                    ? "bg-amber-500/15"
                                    : "bg-blue-500/15"
                            )}>
                                <Icon className={cn("w-4 h-4", config.iconColor)} />
                                {config.showSparkles && (
                                    <motion.div
                                        className="absolute -top-1 -right-1"
                                        animate={{ scale: [1, 1.2, 1], rotate: [0, 10, 0] }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                    >
                                        <Sparkles className="w-3 h-3 text-amber-300" />
                                    </motion.div>
                                )}
                            </div>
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
                    "relative p-4 rounded-xl border backdrop-blur-md overflow-hidden",
                    config.bgColor,
                    "shadow-xl shadow-black/20"
                )}>
                    {/* Subtle background pattern */}
                    <div className="absolute inset-0 opacity-[0.02]">
                        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjIwIiBjeT0iMjAiIHI9IjEiLz48L2c+PC9zdmc+')] bg-repeat" />
                    </div>

                    <div className="relative flex items-start gap-3">
                        <div className="relative">
                            <div className={cn(
                                "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 relative",
                                subscriptionStatus.urgencyLevel === "high"
                                    ? "bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30"
                                    : "bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30"
                            )}>
                                <Icon className={cn("w-6 h-6", config.iconColor)} />
                                {config.showSparkles && (
                                    <>
                                        <motion.div
                                            className="absolute -top-1 -right-1"
                                            animate={{
                                                scale: [1, 1.3, 1],
                                                rotate: [0, 180, 360]
                                            }}
                                            transition={{
                                                duration: 3,
                                                repeat: Infinity,
                                                ease: "easeInOut"
                                            }}
                                        >
                                            <Sparkles className="w-4 h-4 text-amber-300" />
                                        </motion.div>
                                        <motion.div
                                            className="absolute -bottom-1 -left-1"
                                            animate={{
                                                scale: [1, 1.2, 1],
                                                opacity: [0.5, 1, 0.5]
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                delay: 1
                                            }}
                                        >
                                            <Sparkles className="w-3 h-3 text-orange-300" />
                                        </motion.div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className={cn("font-semibold text-sm", config.textColor)}>
                                    {config.title}
                                </h4>
                                <Badge
                                    variant={subscriptionStatus.urgencyLevel === "high" ? "secondary" : "outline"}
                                    className={cn(
                                        "text-xs px-2 py-0.5 font-medium border-0",
                                        subscriptionStatus.urgencyLevel === "high"
                                            ? "bg-amber-500/20 text-amber-300"
                                            : "bg-blue-500/20 text-blue-300"
                                    )}
                                >
                                    {subscriptionStatus.badgeText}
                                </Badge>
                            </div>
                            <p className={cn("text-xs mb-4 leading-relaxed", config.subTextColor)}>
                                {config.subtitle}
                            </p>
                            <Button
                                asChild
                                size="sm"
                                className={cn(
                                    "w-full h-9 text-xs font-medium rounded-lg transition-all duration-300 border-0 relative overflow-hidden group",
                                    config.accentColor,
                                    "hover:scale-[1.02] hover:shadow-lg",
                                    subscriptionStatus.urgencyLevel === "high"
                                        ? "text-white shadow-amber-500/25"
                                        : "text-white shadow-blue-500/25"
                                )}
                            >
                                <Link
                                    href={gymId ? `/${gymId}/admin/subscription/dashboard` : "/subscription/dashboard"}
                                    className="flex items-center justify-center relative overflow-hidden"
                                >
                                    <span className="relative z-10 flex items-center">
                                        <ButtonIcon className="w-4 h-4 mr-2" />
                                        {config.buttonText}
                                        {config.showSparkles && (
                                            <motion.div
                                                className="ml-1"
                                                animate={{ rotate: [0, 10, -10, 0] }}
                                                transition={{ duration: 2, repeat: Infinity }}
                                            >
                                                ✨
                                            </motion.div>
                                        )}
                                    </span>
                                    {/* Button shine effect now inside Link to keep a single child for asChild */}
                                    <motion.div
                                        className="absolute inset-0 bg-white/20 pointer-events-none"
                                        initial={{ x: "-100%" }}
                                        animate={{ x: "100%" }}
                                        transition={{
                                            duration: 2,
                                            repeat: Infinity,
                                            repeatDelay: 3
                                        }}
                                    />
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
