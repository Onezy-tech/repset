"use client";

import { motion, useInView } from "framer-motion";
import { useRef, useState } from "react";
import PricingPlans from '../../pricing/PricingPlans';

const plans = [
  {
    name: 'Basic',
    description: 'Perfect for small gyms getting started',
    monthlyPrice: 49,
    yearlyPrice: 39,
    trialDays: 14,
    popular: false,
    features: [
      'Up to 100 members',
      'Basic member management',
      'Payment processing',
      'Mobile app access',
      'Email support',
      'Basic reporting'
    ],
    allFeatures: [
      'Up to 100 members',
      'Basic member management',
      'Payment processing',
      'Mobile app access',
      'Email support',
      'Basic reporting',
      'Member check-in/out',
      'Class scheduling (5 classes)',
      'Basic analytics',
      'Standard integrations'
    ]
  },
  {
    name: 'Pro',
    description: 'Ideal for growing fitness businesses',
    monthlyPrice: 99,
    yearlyPrice: 79,
    trialDays: 14,
    popular: true,
    features: [
      'Up to 500 members',
      'Advanced member management',
      'Automated billing',
      'Staff management',
      'Priority support',
      'Advanced analytics'
    ],
    allFeatures: [
      'Up to 500 members',
      'Advanced member management',
      'Automated billing',
      'Staff management',
      'Priority support',
      'Advanced analytics',
      'Unlimited classes',
      'Custom branding',
      'Marketing tools',
      'Equipment tracking',
      'Member app customization',
      'API access',
      'Advanced reporting',
      'Inventory management'
    ]
  },
  {
    name: 'Ultimate',
    description: 'Complete solution for established gyms',
    monthlyPrice: 199,
    yearlyPrice: 159,
    trialDays: 30,
    popular: false,
    features: [
      'Unlimited members',
      'Multi-location support',
      'Advanced automation',
      'Custom integrations',
      'Dedicated support',
      'White-label solution'
    ],
    allFeatures: [
      'Unlimited members',
      'Multi-location support',
      'Advanced automation',
      'Custom integrations',
      'Dedicated support',
      'White-label solution',
      'Advanced member segmentation',
      'Predictive analytics',
      'Custom workflows',
      'Advanced marketing automation',
      'Revenue optimization',
      'Custom mobile app',
      'Advanced security features',
      'Compliance management',
      'Custom reporting dashboard'
    ]
  },
  {
    name: 'Enterprise',
    description: 'Tailored solutions for large organizations',
    monthlyPrice: null,
    yearlyPrice: null,
    trialDays: 30,
    popular: false,
    isCustom: true,
    features: [
      'Custom member limits',
      'Enterprise integrations',
      'Dedicated infrastructure',
      'Custom development',
      '24/7 phone support',
      'On-site training'
    ],
    allFeatures: [
      'Custom member limits',
      'Enterprise integrations',
      'Dedicated infrastructure',
      'Custom development',
      '24/7 phone support',
      'On-site training',
      'Custom SLA agreements',
      'Advanced security compliance',
      'Custom feature development',
      'Dedicated account manager',
      'Priority feature requests',
      'Custom data migration',
      'Advanced user permissions',
      'Custom reporting suite',
      'Enterprise-grade backup'
    ]
  }
];

export default function Pricing() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [isYearly, setIsYearly] = useState(false);
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);

  const toggleExpanded = (planName: string) => {
    setExpandedPlan(expandedPlan === planName ? null : planName);
  };

  // Get features to display - just show what the plan includes (traditional approach)
  const getDisplayFeatures = (plan: typeof plans[0], isExpanded: boolean) => {
    const featuresToShow = isExpanded ? plan.allFeatures : plan.features;
    return featuresToShow.map(feature => ({
      name: feature,
      included: true // For home page, just show included features
    }));
  };

  return (
    <section
      id="pricing"
      ref={ref}
      className="py-16 sm:py-24 lg:py-32 bg-gradient-to-b from-gray-950 to-gray-900 relative overflow-hidden scroll-offset"
    >
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/3 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/3 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-600/5 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-6 sm:mb-12 lg:mb-16"
        >
          <div className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-4 sm:mb-6">
            <i className="ri-star-line mr-2 text-red-400"></i>
            <span className="text-red-400 text-xs sm:text-sm font-medium">
              Choose Your Perfect Plan
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight px-4">
            Simple, Transparent
            <span className="block bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Pricing
            </span>
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto px-4">
            Scale your gym business with RepSet's powerful management platform.
            Choose the plan that fits your needs and grow with confidence.
          </p>
        </motion.div>
        <motion.div>
          <PricingPlans />
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-center mt-16 px-4"
        >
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
        </motion.div>
      </div>
    </section>
  );
}
