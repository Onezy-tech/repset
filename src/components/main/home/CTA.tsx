"use client";

import { motion, useInView, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRef } from "react";

export default function CTA() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);

  return (
    <section
      ref={ref}
      className="py-16 sm:py-24 lg:py-32 relative overflow-hidden"
      style={{
        backgroundImage:
          "url(https://readdy.ai/api/search-image?query=Professional%20fitness%20center%20with%20modern%20equipment%2C%20clean%20environment%2C%20motivational%20atmosphere%2C%20red%20and%20orange%20accent%20lighting%2C%20dynamic%20workout%20space%2C%20business%20success%20concept&width=1920&height=600&seq=cta1&orientation=landscape)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-red-900/80 to-orange-900/90"></div>

      {/* Background Elements */}
      <motion.div style={{ y }} className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-600/5 rounded-full blur-3xl"></div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center bg-black/20 backdrop-blur-sm rounded-3xl p-8 sm:p-12 lg:p-16"
        >
          {/* Badge */}
          <div className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-6 sm:mb-8">
            <span className="w-2 h-2 bg-red-500 rounded-full mr-2 sm:mr-3 animate-pulse"></span>
            <span className="text-red-400 text-xs sm:text-sm font-medium">
              Join 500+ successful gyms today
            </span>
          </div>

          {/* Heading */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight px-4"
          >
            Ready to Transform
            <br />
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Your Fitness Business?
            </span>
          </motion.h2>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-base sm:text-lg lg:text-xl text-gray-300 mb-8 sm:mb-12 max-w-3xl mx-auto px-4"
          >
            Start your 14-day free trial today. No credit card required.
            Experience the complete gym management ecosystem that grows with
            your business.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center mb-8 sm:mb-12 px-4"
          >
            <Link href="/gym/register">
              <motion.div
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 20px 40px rgba(239, 68, 68, 0.4)",
                }}
                whileTap={{ scale: 0.95 }}
                className="group relative bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-8 sm:px-10 py-3 sm:py-4 rounded-xl text-base sm:text-lg font-bold transition-all duration-300 shadow-xl overflow-hidden w-full sm:w-auto whitespace-nowrap cursor-pointer"
              >
                <span className="relative z-10 flex items-center justify-center">
                  Start Free Trial
                  <i className="ri-arrow-right-line ml-2 group-hover:translate-x-1 transition-transform duration-200"></i>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </motion.div>
            </Link>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group flex items-center justify-center text-gray-300 hover:text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl border border-gray-700 hover:border-red-500/50 transition-all duration-300 w-full sm:w-auto whitespace-nowrap"
            >
              <i className="ri-calendar-line text-lg sm:text-xl mr-2 sm:mr-3 text-red-400 group-hover:scale-110 transition-transform duration-200"></i>
              Schedule Demo
            </motion.button>
          </motion.div>

          {/* Trust Indicators */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-8 text-sm text-gray-400 px-4"
          >
            <div className="flex items-center gap-2">
              <i className="ri-shield-check-line text-green-400"></i>
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="ri-credit-card-line text-blue-400"></i>
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="ri-customer-service-2-line text-red-400"></i>
              <span>24/7 support included</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
