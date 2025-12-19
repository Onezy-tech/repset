"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { Check, Crown, Sparkles, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface PlanSelectorProps {
    onPlanSelect?: (planId: string) => void;
    showTrialOptions?: boolean;
    className?: string;
}

export function PlanSelector({
    onPlanSelect,
    showTrialOptions = true,
    className
}: PlanSelectorProps) {
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const router = useRouter();

    const { data: plansData, isLoading } = api.platform.subscription.getAvailablePlans.useQuery();
    const { data: currentSubscription } = api.platform.subscription.getMy.useQuery();
    const { data: trialEligibility } = api.platform.subscription.checkTrialEligibility.useQuery(
        { planId: selectedPlan || "" },
        { enabled: !!selectedPlan }
    );

    const startTrialMutation = api.platform.subscription.startTrial.useMutation();
    const createSubscriptionMutation = api.platform.subscription.create.useMutation();

    const handlePlanSelect = (planId: string) => {
        setSelectedPlan(planId);
        onPlanSelect?.(planId);
    };

    const handleStartTrial = async (planId: string) => {
        setIsProcessing(true);
        try {
            const result = await startTrialMutation.mutateAsync({ planId });
            if (result.success) {
                toast.success("Trial started successfully!");
                router.push("/subscription/dashboard");
            }
        } catch (error) {
            toast.error("Failed to start trial. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSubscribe = async (planId: string) => {
        setIsProcessing(true);
        try {
            const result = await createSubscriptionMutation.mutateAsync({ planId });
            if (result.success && result.data) {
                router.push(`/subscription/payment?subscriptionId=${result.data.id}`);
            }
        } catch (error) {
            toast.error("Failed to create subscription. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    const getPlanIcon = (planName: string) => {
        const name = planName.toLowerCase();
        if (name.includes("basic") || name.includes("starter")) {
            return <Zap className="h-6 w-6" />;
        }
        if (name.includes("pro") || name.includes("professional")) {
            return <Sparkles className="h-6 w-6" />;
        }
        if (name.includes("enterprise") || name.includes("premium")) {
            return <Crown className="h-6 w-6" />;
        }
        return <Zap className="h-6 w-6" />;
    };

    const isCurrentPlan = (planId: string) => {
        return currentSubscription?.data?.planId === planId;
    };

    if (isLoading) {
        return (
            <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-96 bg-muted animate-pulse rounded-lg" />
                ))}
            </div>
        );
    }

    if (!plansData?.data || plansData.data.length === 0) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle>No Plans Available</CardTitle>
                    <CardDescription>
                        There are no subscription plans available at the moment.
                    </CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
            {plansData.data.map((plan: any) => {
                const isSelected = selectedPlan === plan.id;
                const isCurrent = isCurrentPlan(plan.id);
                const hasTrialEligibility = selectedPlan === plan.id && trialEligibility?.data?.eligible;
                const trialDays = plan.trialDuration;

                return (
                    <Card
                        key={plan.id}
                        className={`relative cursor-pointer transition-all duration-200 hover:shadow-lg ${isSelected ? "ring-2 ring-primary" : ""
                            } ${isCurrent ? "border-green-500" : ""}`}
                        onClick={() => handlePlanSelect(plan.id)}
                    >
                        {isCurrent && (
                            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                                <Badge className="bg-green-500 text-white">Current Plan</Badge>
                            </div>
                        )}

                        {trialDays > 0 && !isCurrent && (
                            <div className="absolute -top-3 right-4">
                                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                                    {trialDays} Day Trial
                                </Badge>
                            </div>
                        )}

                        <CardHeader className="text-center pb-4">
                            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                                {getPlanIcon(plan.name)}
                            </div>
                            <CardTitle className="text-xl">{plan.name}</CardTitle>
                            <CardDescription className="min-h-[2.5rem]">
                                {plan.description}
                            </CardDescription>
                            <div className="pt-4">
                                <div className="text-3xl font-bold">
                                    ₹{Number(plan.price).toLocaleString()}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    per {plan.duration} days
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            {/* Plan Features */}
                            <div className="space-y-2">
                                <div className="flex items-center text-sm">
                                    <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                                    <span>
                                        {plan.gymLimit === -1 ? "Unlimited" : plan.gymLimit} gym
                                        {plan.gymLimit !== 1 ? "s" : ""}
                                    </span>
                                </div>

                                {trialDays > 0 && (
                                    <div className="flex items-center text-sm">
                                        <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                                        <span>{trialDays} days free trial</span>
                                    </div>
                                )}

                                <div className="flex items-center text-sm">
                                    <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                                    <span>24/7 support</span>
                                </div>

                                <div className="flex items-center text-sm">
                                    <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                                    <span>Advanced analytics</span>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-2 pt-4">
                                {isCurrent ? (
                                    <Button disabled className="w-full">
                                        Current Plan
                                    </Button>
                                ) : (
                                    <>
                                        {showTrialOptions && trialDays > 0 && hasTrialEligibility && (
                                            <Button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleStartTrial(plan.id);
                                                }}
                                                disabled={isProcessing}
                                                className="w-full"
                                                variant="outline"
                                            >
                                                {isProcessing ? "Starting..." : `Start ${trialDays}-Day Trial`}
                                            </Button>
                                        )}

                                        <Button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSubscribe(plan.id);
                                            }}
                                            disabled={isProcessing}
                                            className="w-full"
                                        >
                                            {isProcessing ? "Processing..." : "Subscribe Now"}
                                        </Button>
                                    </>
                                )}
                            </div>

                            {/* Trial Eligibility Info */}
                            {selectedPlan === plan.id && trialEligibility?.data && !trialEligibility.data.eligible && (
                                <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                                    {trialEligibility.data.reason}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
