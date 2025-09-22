"use client";

import { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function Pricing() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [isAnnual, setIsAnnual] = useState(true);
  const router = useRouter();

  const plans = [
    {
      name: "Starter",
      description: "Perfect for small gyms and studios",
      monthlyPrice: 99,
      annualPrice: 79,
      features: [
        "Up to 200 members",
        "Basic member management",
        "Class scheduling",
        "Payment processing",
        "Mobile app access",
        "Email support",
      ],
      popular: false,
      cta: "Start Free Trial",
      directPayment: true,
    },
    {
      name: "Professional",
      description: "Ideal for growing fitness businesses",
      monthlyPrice: 199,
      annualPrice: 159,
      features: [
        "Up to 1,000 members",
        "Advanced analytics",
        "Multi-location support",
        "Staff management",
        "Custom branding",
        "API access",
        "Priority support",
      ],
      popular: true,
      cta: "Start Free Trial",
      directPayment: true,
    },
    {
      name: "Enterprise",
      description: "For large chains and franchises",
      monthlyPrice: 399,
      annualPrice: 319,
      features: [
        "Unlimited members",
        "White-label solution",
        "Advanced integrations",
        "Custom development",
        "Dedicated account manager",
        "24/7 phone support",
        "SLA guarantee",
      ],
      popular: false,
      cta: "Contact Sales",
      directPayment: false,
    },
  ];

  const handlePlanAction = (plan: any) => {
    if (plan.directPayment) {
      // Redirect to unified subscription dashboard for direct payment
      router.push('/subscription/dashboard');
      toast.success(`Redirecting to start your ${plan.name} trial...`);
    } else if (plan.cta === "Contact Sales") {
      // Handle contact sales action
      window.open('mailto:sales@repset.com?subject=Enterprise Plan Inquiry', '_blank');
    } else {
      // Default action - redirect to subscription dashboard
      router.push('/subscription/dashboard');
    }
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
            <span className="text-red-400 text-xs sm:text-sm font-medium uppercase tracking-wider">
              Flexible Pricing
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight px-4">
            Choose Your{" "}
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Growth Plan
            </span>
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto px-4">
            Scale at your own pace with transparent pricing. No hidden fees, no
            setup costs.
          </p>
        </motion.div>

        {/* Billing Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex justify-center mb-6 sm:mb-10 px-4"
        >
          <div className="bg-gray-800/40 backdrop-blur-sm border border-gray-700/50 rounded-xl p-1 flex">
            <button
              onClick={() => setIsAnnual(false)}
              className={`px-4 sm:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base font-medium transition-all duration-300 whitespace-nowrap ${
                !isAnnual
                  ? "bg-red-500 text-white shadow-lg"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setIsAnnual(true)}
              className={`px-4 sm:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base font-medium transition-all duration-300 relative whitespace-nowrap ${
                isAnnual
                  ? "bg-red-500 text-white shadow-lg"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Annual
              <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                Save 20%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {plans.map((plan, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{
                y: -10,
                transition: { duration: 0.2 },
              }}
              className={`relative bg-gray-800/40 backdrop-blur-sm border rounded-2xl p-6 sm:p-8 transition-all duration-300 ${
                plan.popular
                  ? "border-red-500/50 bg-red-500/5"
                  : "border-gray-700/50 hover:border-red-500/30"
              }`}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <div className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-1 rounded-full text-sm font-bold">
                    Most Popular
                  </div>
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6 sm:mb-8">
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
                  {plan.name}
                </h3>
                <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-6">
                  {plan.description}
                </p>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-3xl sm:text-4xl lg:text-5xl font-black text-white">
                    ${isAnnual ? plan.annualPrice : plan.monthlyPrice}
                  </span>
                  <span className="text-gray-400 text-sm sm:text-base">
                    /month
                  </span>
                </div>
                {isAnnual && (
                  <div className="text-green-400 text-xs sm:text-sm mt-1">
                    Save ${(plan.monthlyPrice - plan.annualPrice) * 12}/year
                  </div>
                )}
              </div>

              {/* Features */}
              <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
                {plan.features.map((feature, featureIndex) => (
                  <div key={featureIndex} className="flex items-center gap-3">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <i className="ri-check-line text-red-400 text-lg"></i>
                    </div>
                    <span className="text-sm sm:text-base text-gray-300">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {/* CTA Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePlanAction(plan)}
                className={`w-full py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-base transition-all duration-300 whitespace-nowrap ${
                  plan.popular
                    ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-xl"
                    : "bg-gray-700/50 hover:bg-gray-600/50 text-white border border-gray-600/50 hover:border-red-500/50"
                }`}
              >
                {plan.directPayment ? `⚡ ${plan.cta}` : plan.cta}
              </motion.button>
            </motion.div>
          ))}
        </div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-center mt-12 sm:mt-16 px-4"
        >
          <p className="text-sm sm:text-base text-gray-400">
            All plans include 14-day free trial • No setup fees • Cancel anytime
          </p>
        </motion.div>
      </div>
    </section>
  );
}
