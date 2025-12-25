"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import PricingPlans from '../../pricing/PricingPlans';

export default function Pricing() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section
      id="pricing"
      ref={ref}
      className="py-16 sm:py-24 lg:py-32 bg-gradient-to-bl from-gray-900 via-gray-950 to-black relative overflow-hidden scroll-offset"
    >
      {/* Enhanced Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-bl from-red-900/8 via-transparent to-red-800/4"></div>
        <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-red-600/8 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-radial from-red-500/5 to-transparent rounded-full"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-radial from-red-600/4 to-transparent rounded-full"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-6 sm:mb-12 lg:mb-8"
        >
          <div className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-4 sm:mb-6">
            <i className="ri-star-line mr-2 text-red-400"></i>
            <span className="text-red-400 text-xs sm:text-sm font-medium">
              Choose Your Perfect Plan
            </span>
          </div>
          <h2 className="text-3xl flex gap-5 justify-center sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-relaxed">
            Simple, Transparent
            <span className="inline-block bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent pb-3">
              Pricing
            </span>
          </h2>
          <p className="text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto">
            Scale your gym business with RepSet's powerful management platform.
            Choose the plan that fits your needs and grow with confidence.
          </p>
        </motion.div>
        <motion.div>
          <PricingPlans />
        </motion.div>

      </div>
    </section>
  );
}
