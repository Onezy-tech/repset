'use client';

import { PRICING_PLANS } from '@/lib/pricing/data';
import { Link } from 'lucide-react';

import { useState } from 'react';

export default function PricingPlans() {
    const [isYearly, setIsYearly] = useState(false);
    const [expandedPlan, setExpandedPlan] = useState<string | null>(null);

    const toggleExpanded = (planId: string) => {
        setExpandedPlan(expandedPlan === planId ? null : planId);
    };

    // Helper function to get all features from a plan
    const getAllFeatures = (plan: typeof PRICING_PLANS[0]) => {
        return plan.features.flatMap(category => category.items);
    };

    // Create a comprehensive list of all possible features across all plans
    const getAllPossibleFeatures = () => {
        const allFeatures = new Set<string>();
        PRICING_PLANS.forEach(plan => {
            plan.features.forEach(category => {
                category.items.forEach(item => allFeatures.add(item));
            });
        });
        return Array.from(allFeatures);
    };

    // Get features to display for each plan (with comparative ticks)
    const getDisplayFeatures = (plan: typeof PRICING_PLANS[0], isExpanded: boolean) => {
        const planFeatures = getAllFeatures(plan);
        const allPossibleFeatures = getAllPossibleFeatures();
        const maxFeatures = isExpanded ? allPossibleFeatures.length : 10;

        const displayFeatures = allPossibleFeatures.slice(0, maxFeatures).map(feature => ({
            name: feature,
            included: planFeatures.includes(feature)
        }));

        return displayFeatures;
    };

    // Helper function to calculate yearly savings
    const calculateSavings = (plan: typeof PRICING_PLANS[0]) => {
        if (!plan.monthlyPrice || !plan.yearlyPrice) return 0;
        const monthlyTotal = plan.monthlyPrice * 12;
        const yearlyTotal = plan.yearlyPrice * 12;
        return monthlyTotal - yearlyTotal;
    };

    return (
        <section className="py-24 relative">
            <div className="max-w-7xl mx-auto px-6">
                {/* Billing Toggle */}
                <div className="flex items-center justify-center mb-16">
                    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-full p-1">
                        <div className="flex items-center">
                            <button
                                onClick={() => setIsYearly(false)}
                                className={`px-6 py-3 rounded-full text-sm font-medium transition-all whitespace-nowrap ${!isYearly
                                    ? 'bg-red-500 text-white shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                                    }`}
                            >
                                Monthly
                            </button>
                            <button
                                onClick={() => setIsYearly(true)}
                                className={`px-6 py-3 rounded-full text-sm font-medium transition-all whitespace-nowrap ${isYearly
                                    ? 'bg-red-500 text-white shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                                    }`}
                            >
                                Yearly
                                <span className="ml-2 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">
                                    Save 10%
                                </span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Plans Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {PRICING_PLANS.map((plan) => (
                        <div
                            key={plan.id}
                            className={`relative bg-gray-900/50 backdrop-blur-sm border rounded-2xl p-8 transition-all duration-300 hover:scale-105 ${plan.popular
                                ? 'border-red-500 shadow-2xl shadow-red-500/20'
                                : 'border-gray-800 hover:border-gray-700'
                                }`}
                        >
                            {plan.popular && (
                                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                                    <div className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap">
                                        Most Popular
                                    </div>
                                </div>
                            )}

                            <div className="text-center mb-8">
                                <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                                <p className="text-gray-400 text-sm mb-6">{plan.description}</p>

                                {plan.isCustom ? (
                                    <div className="mb-4">
                                        <div className="text-4xl font-bold text-white mb-2">Custom</div>
                                        <div className="text-gray-400 text-sm">Contact for pricing</div>
                                    </div>
                                ) : (
                                    <div className="mb-4">
                                        <div className="text-4xl font-bold text-white mb-2">
                                            ₹{isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                                            <span className="text-lg text-gray-400 font-normal">/month</span>
                                        </div>
                                        {isYearly && plan.yearlyPrice && (
                                            <div className="text-sm text-green-400">
                                                Billed annually (₹{(plan.yearlyPrice * 12).toLocaleString()}/year)
                                                <br />
                                                <span className="text-green-300 font-medium">
                                                    Save ₹{calculateSavings(plan).toLocaleString()} per year
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {plan.trialDays > 0 && (
                                    <div className="text-sm text-gray-400 mb-6">
                                        {plan.trialDays}-day free trial
                                    </div>
                                )}
                            </div>

                            {/* Comparative Features List */}
                            <div className="space-y-3 mb-8">
                                {getDisplayFeatures(plan, expandedPlan === plan.id).map((feature, index) => (
                                    <div key={index} className="flex items-start">
                                        {feature.included ? (
                                            <i className="ri-check-line text-green-400 mr-3 mt-0.5 flex-shrink-0"></i>
                                        ) : (
                                            <i className="ri-close-line text-gray-600 mr-3 mt-0.5 flex-shrink-0"></i>
                                        )}
                                        <span className={`text-sm ${feature.included ? 'text-gray-300' : 'text-gray-500 line-through'
                                            }`}>
                                            {feature.name}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* View All Features Button */}
                            {getAllPossibleFeatures().length > 10 && (
                                <button
                                    onClick={() => toggleExpanded(plan.id)}
                                    className="w-full text-red-400 hover:text-red-300 text-sm font-medium mb-6 transition-colors"
                                >
                                    {expandedPlan === plan.id ? 'View Less Features' : 'View All Features'}
                                    <i className={`ri-arrow-${expandedPlan === plan.id ? 'up' : 'down'}-s-line ml-1`}></i>
                                </button>
                            )}

                            {/* CTA Button */}
                            {plan.isCustom ? (
                                <a
                                    href="mailto:repset.onezy@gmail.com?subject=Custom Plan Inquiry"
                                    className="w-full bg-gray-800 hover:bg-gray-700 text-white py-3 px-6 rounded-xl font-medium transition-all duration-300 text-center block whitespace-nowrap"
                                >
                                    Contact Sales
                                </a>
                            ) : (
                                <Link
                                    href="/gym/register"
                                    className={`w-full py-3 px-6 rounded-xl font-medium transition-all duration-300 text-center block whitespace-nowrap ${plan.popular
                                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg'
                                        : 'bg-gray-800 hover:bg-gray-700 text-white'
                                        }`}
                                >
                                    Start Free Trial
                                </Link>
                            )}
                        </div>
                    ))}
                </div>

                {/* Bottom CTA */}
                <div className="text-center mt-16">
                    <p className="text-gray-400 mb-4">
                        Need help choosing the right plan for your gym?
                    </p>
                    <a
                        href="mailto:repset.onezy@gmail.com?subject=Plan Selection Help"
                        className="inline-flex items-center text-red-400 hover:text-red-300 font-medium transition-colors"
                    >
                        Talk to our experts
                        <i className="ri-arrow-right-line ml-2"></i>
                    </a>
                </div>
            </div>
        </section>
    );
}

export { PricingPlans };

