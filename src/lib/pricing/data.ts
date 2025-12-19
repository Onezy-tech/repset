/**
 * Centralized pricing data configuration
 * This file contains the normalized plan data extracted from existing components
 */

import { ComparisonFeature, FAQItem, PricingData, PricingPlan } from "./types";

export const PRICING_PLANS: PricingPlan[] = [
    {
        id: "launch",
        name: "Launch",
        tagline: "Transform your gym from chaos to control in 7 days",
        description: "Perfect for small gyms getting started",
        monthlyPrice: 799,
        yearlyPrice: Math.floor(799 * 0.9), // 10% discount for yearly
        tier: 1,
        gymLimit: 1,
        trialDays: 90,
        popular: false,
        recommended: false,
        isCustom: false,
        icon: "Zap",
        gradient: "from-gray-600 to-gray-800",
        borderColor: "border-gray-600",
        buttonStyle: "bg-gray-600 hover:bg-gray-700 text-white",
        features: [
            {
                category: "Foundation Essentials",
                items: [
                    "Streamlined member onboarding system",
                    "Instant attendance tracking & insights",
                    "Automated payment collection & receipts",
                    "Professional email communication suite"
                ]
            },
            {
                category: "Growth Accelerators",
                items: [
                    "Support for up to 100 active members",
                    "Essential business intelligence reports",
                    "Priority email support with 24hr response",
                    "Mobile-optimized member portal"
                ]
            }
        ],
        limitations: [
            "Single location focus",
            "Essential feature set only",
            "Basic analytics dashboard",
            "Self-service support model"
        ],
        comparisonFeatures: {
            "Gym Locations": 1,
            "Member Limit": 100,
            "Branding": "RepSet",
            "Feature Set": "Standard",
            "Mobile App": false,
            "Development": false,
            "Support": "Email",
            "Integrations": "Standard",
            "Implementation": "Self-service",
            "Member Management": true,
            "Payment Processing": true,
            "Attendance Tracking": true,
            "Email Communication": true,
            "Basic Analytics": true,
            "Advanced Analytics": false,
            "Staff Management": false,
            "Multi-location": false,
            "Custom Branding": false,
            "API Access": false
        }
    },
    {
        id: "scale",
        name: "Scale",
        tagline: "Multiply your revenue while working half the hours",
        description: "Ideal for growing gyms with multiple locations",
        monthlyPrice: 1699,
        yearlyPrice: Math.floor(1699 * 0.9), // 10% discount for yearly
        tier: 2,
        gymLimit: 3,
        trialDays: 180,
        popular: true,
        recommended: true,
        isCustom: false,
        icon: "Star",
        gradient: "from-blue-600 to-purple-600",
        borderColor: "border-blue-500",
        buttonStyle: "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white",
        features: [
            {
                category: "Revenue Multipliers",
                items: [
                    "AI-powered member retention system",
                    "Predictive attendance & churn prevention",
                    "Automated recurring revenue collection",
                    "Multi-channel engagement (Email + WhatsApp)"
                ]
            },
            {
                category: "Team Optimization",
                items: [
                    "Complete staff productivity tracking",
                    "Automated payroll & performance metrics",
                    "Role-based access & accountability systems",
                    "Staff efficiency optimization tools"
                ]
            },
            {
                category: "Business Intelligence",
                items: [
                    "Real-time profit & loss analytics",
                    "Member lifetime value predictions",
                    "Peak hour optimization insights",
                    "Custom business performance reports"
                ]
            },
            {
                category: "Growth Automation",
                items: [
                    "Automated member journey workflows",
                    "Targeted retention campaigns",
                    "Payment reminders",
                    "Event notifications"
                ]
            }
        ],
        limitations: [
            "Up to 3 gym locations",
            "Up to 1000 members per gym",
            "Standard support response time"
        ],
        comparisonFeatures: {
            "Gym Locations": 3,
            "Member Limit": 3000,
            "Branding": "RepSet",
            "Feature Set": "Advanced",
            "Mobile App": "Standard",
            "Development": false,
            "Support": "Priority",
            "Integrations": "Advanced",
            "Implementation": "Guided",
            "Member Management": true,
            "Payment Processing": true,
            "Attendance Tracking": true,
            "Email Communication": true,
            "Basic Analytics": true,
            "Advanced Analytics": true,
            "Staff Management": true,
            "Multi-location": true,
            "Custom Branding": false,
            "API Access": "Standard"
        }
    },
    {
        id: "dominate",
        name: "Dominate",
        tagline: "Crush your competition & build a fitness empire",
        description: "For established gym chains ready to dominate their market",
        monthlyPrice: 3499,
        yearlyPrice: Math.floor(3499 * 0.9), // 10% discount for yearly
        tier: 3,
        gymLimit: 5,
        trialDays: 180,
        popular: false,
        recommended: false,
        isCustom: false,
        icon: "Crown",
        gradient: "from-amber-500 to-orange-600",
        borderColor: "border-amber-500",
        buttonStyle: "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white",
        features: [
            {
                category: "Market Domination Tools",
                items: [
                    "Multi-location empire management (5 gyms)",
                    "Unlimited member acquisition system",
                    "Branded mobile app for member loyalty",
                    "Competitive intelligence & market analysis"
                ]
            },
            {
                category: "AI-Powered Growth Engine",
                items: [
                    "Predictive member behavior analytics",
                    "Automated profit optimization algorithms",
                    "Smart pricing & upselling recommendations",
                    "Advanced competitor benchmarking"
                ]
            },
            {
                category: "VIP Success Partnership",
                items: [
                    "Dedicated success manager (phone & email)",
                    "Monthly strategy optimization calls",
                    "Priority feature requests & development",
                    "Exclusive mastermind community access"
                ]
            }
        ],
        limitations: [],
        comparisonFeatures: {
            "Gym Locations": 5,
            "Member Limit": "Unlimited",
            "Branding": "RepSet",
            "Feature Set": "Premium",
            "Mobile App": "Branded",
            "Development": false,
            "Support": "VIP",
            "Integrations": "Premium",
            "Implementation": "Managed",
            "Member Management": true,
            "Payment Processing": true,
            "Attendance Tracking": true,
            "Email Communication": true,
            "Basic Analytics": true,
            "Advanced Analytics": true,
            "Staff Management": true,
            "Multi-location": true,
            "Custom Branding": "Partial",
            "API Access": "Premium"
        }
    },
    {
        id: "enterprise",
        name: "Enterprise",
        tagline: "Custom-built fitness empire solutions that print money",
        description: "Fully customized solutions for large fitness enterprises",
        monthlyPrice: null, // Custom pricing
        yearlyPrice: null, // Custom pricing
        tier: 4,
        gymLimit: 999, // Unlimited
        trialDays: 0, // Custom demo
        popular: false,
        recommended: false,
        isCustom: true,
        icon: "Crown",
        gradient: "from-purple-600 to-pink-600",
        borderColor: "border-purple-500",
        buttonStyle: "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white",
        features: [
            {
                category: "Custom Development",
                items: [
                    "Bespoke feature development for your needs",
                    "Custom integrations with existing systems",
                    "Tailored workflows & business logic",
                    "Proprietary algorithm development"
                ]
            },
            {
                category: "White-Label Branding",
                items: [
                    "Complete platform rebranding with your identity",
                    "Custom mobile app with your branding",
                    "Personalized domain & hosting setup",
                    "Custom UI/UX design & themes"
                ]
            },
            {
                category: "Enterprise Support",
                items: [
                    "Dedicated development team assignment",
                    "Priority feature development queue",
                    "Custom training & implementation",
                    "Ongoing maintenance & updates"
                ]
            }
        ],
        limitations: [],
        comparisonFeatures: {
            "Gym Locations": "Unlimited",
            "Member Limit": "Unlimited",
            "Branding": "Your Brand",
            "Feature Set": "Custom Built",
            "Mobile App": "White-label",
            "Development": "Bespoke",
            "Support": "Dedicated Team",
            "Integrations": "Custom API",
            "Implementation": "Full Service",
            "Member Management": true,
            "Payment Processing": true,
            "Attendance Tracking": true,
            "Email Communication": true,
            "Basic Analytics": true,
            "Advanced Analytics": true,
            "Staff Management": true,
            "Multi-location": true,
            "Custom Branding": true,
            "API Access": "Full"
        }
    }
];

export const COMPARISON_FEATURES: ComparisonFeature[] = [
    { feature: "Gym Locations", values: ["1", "3", "5", "Unlimited"] },
    { feature: "Member Limit", values: ["100", "3,000", "Unlimited", "Unlimited"] },
    { feature: "Branding", values: ["RepSet", "RepSet", "RepSet", "Your Brand"] },
    { feature: "Feature Set", values: ["Standard", "Advanced", "Premium", "Custom Built"] },
    { feature: "Mobile App", values: ["❌", "Standard", "Branded", "White-label"] },
    { feature: "Development", values: ["❌", "❌", "❌", "Bespoke"] },
    { feature: "Support", values: ["Email", "Priority", "VIP", "Dedicated Team"] },
    { feature: "Integrations", values: ["Standard", "Advanced", "Premium", "Custom API"] },
    { feature: "Implementation", values: ["Self-service", "Guided", "Managed", "Full Service"] },
    { feature: "Member Management", values: ["✅", "✅", "✅", "✅"] },
    { feature: "Payment Processing", values: ["✅", "✅", "✅", "✅"] },
    { feature: "Attendance Tracking", values: ["✅", "✅", "✅", "✅"] },
    { feature: "Email Communication", values: ["✅", "✅", "✅", "✅"] },
    { feature: "Basic Analytics", values: ["✅", "✅", "✅", "✅"] },
    { feature: "Advanced Analytics", values: ["❌", "✅", "✅", "✅"] },
    { feature: "Staff Management", values: ["❌", "✅", "✅", "✅"] },
    { feature: "Multi-location", values: ["❌", "✅", "✅", "✅"] },
    { feature: "Custom Branding", values: ["❌", "❌", "Partial", "✅"] },
    { feature: "API Access", values: ["❌", "Standard", "Premium", "Full"] }
];

export const FAQ_ITEMS: FAQItem[] = [
    {
        question: "Can I change plans anytime?",
        answer: "Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately."
    },
    {
        question: "What happens after the trial?",
        answer: "After your trial ends, you'll be automatically subscribed to your chosen plan. Cancel anytime during the trial with no charges."
    },
    {
        question: "Is there a setup fee?",
        answer: "No setup fees, no hidden costs. The price you see is exactly what you pay."
    },
    {
        question: "Can I cancel anytime?",
        answer: "Yes, you can cancel your subscription at any time. You'll continue to have access until the end of your billing period."
    },
    {
        question: "Do you offer custom integrations?",
        answer: "Yes, our Enterprise plan includes custom integrations with your existing systems. Contact our sales team for details."
    },
    {
        question: "What kind of support do you provide?",
        answer: "Support varies by plan: Launch includes email support, Scale offers priority support, Dominate provides VIP support, and Enterprise includes a dedicated support team."
    }
];

export const PRICING_DATA: PricingData = {
    plans: PRICING_PLANS,
    comparisonFeatures: COMPARISON_FEATURES,
    faqItems: FAQ_ITEMS
};
