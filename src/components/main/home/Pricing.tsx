"use client";

import { motion, useInView } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";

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
      className="py-16 sm:py-24 lg:py-32 bg-gradient-to-b from-gray-950 to-gray-900 relative overflow-hidden"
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

        {/* Billing Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex justify-center mb-6 sm:mb-10 px-4"
        >
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-full p-1">
            <div className="flex items-center">
              <button
                onClick={() => setIsYearly(false)}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-full text-sm sm:text-base font-medium transition-all whitespace-nowrap ${
                  !isYearly
                    ? 'bg-red-500 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsYearly(true)}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-full text-sm sm:text-base font-medium transition-all whitespace-nowrap ${
                  isYearly
                    ? 'bg-red-500 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Yearly
                <span className="ml-2 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">
                  Save 20%
                </span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {plans.map((plan, index: number) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{
                scale: 1.05,
                transition: { duration: 0.3 },
              }}
              className={`relative bg-gray-900/50 backdrop-blur-sm border rounded-2xl p-8 transition-all duration-300 ${
                plan.popular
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
                      ${isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                      <span className="text-lg text-gray-400 font-normal">/month</span>
                    </div>
                    {isYearly && (
                      <div className="text-sm text-green-400">
                        Billed annually (${(plan.yearlyPrice! * 12).toLocaleString()}/year)
                      </div>
                    )}
                  </div>
                )}

                <div className="text-sm text-gray-400 mb-6">
                  {plan.trialDays}-day free trial
                </div>
              </div>

              {/* Comparative Features List */}
              <div className="space-y-3 mb-8">
                {getDisplayFeatures(plan, expandedPlan === plan.name).map((feature, featureIndex) => (
                  <div key={featureIndex} className="flex items-start">
                    {feature.included ? (
                      <i className="ri-check-line text-green-400 mr-3 mt-0.5 flex-shrink-0"></i>
                    ) : (
                      <i className="ri-close-line text-gray-600 mr-3 mt-0.5 flex-shrink-0"></i>
                    )}
                    <span className={`text-sm ${
                      feature.included ? 'text-gray-300' : 'text-gray-500 line-through'
                    }`}>
                      {feature.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* View All Features Button */}
              <button
                onClick={() => toggleExpanded(plan.name)}
                className="w-full text-red-400 hover:text-red-300 text-sm font-medium mb-6 transition-colors"
              >
                {expandedPlan === plan.name ? 'View Less Features' : 'View All Features'}
                <i className={`ri-arrow-${expandedPlan === plan.name ? 'up' : 'down'}-s-line ml-1`}></i>
              </button>

              {/* CTA Button */}
              {plan.isCustom ? (
                <Link
                  href="/contact"
                  className="w-full bg-gray-800 hover:bg-gray-700 text-white py-3 px-6 rounded-xl font-medium transition-all duration-300 text-center block whitespace-nowrap"
                >
                  Contact Sales
                </Link>
              ) : (
                <Link
                  href="/gym/register"
                  className={`w-full py-3 px-6 rounded-xl font-medium transition-all duration-300 text-center block whitespace-nowrap ${
                    plan.popular
                      ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg'
                      : 'bg-gray-800 hover:bg-gray-700 text-white'
                  }`}
                >
                  Start Free Trial
                </Link>
              )}
            </motion.div>
          ))}
        </div>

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
          <Link
            href="/contact"
            className="inline-flex items-center text-red-400 hover:text-red-300 font-medium transition-colors"
          >
            Talk to our experts
            <i className="ri-arrow-right-line ml-2"></i>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
