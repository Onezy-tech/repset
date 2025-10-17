"use client";

import { motion, useInView } from "framer-motion";
import Link from "next/link";
import { useRef } from "react";

export default function Features() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const features = [
    {
      icon: "ri-team-line",
      title: "Member Management",
      description:
        "Complete member profiles, check-ins, subscriptions, and engagement tracking in one unified dashboard.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Dark%20modern%20gym%20member%20management%20dashboard%20interface%20with%20red%20accents%20and%20black%20background%2C%20professional%20SaaS%20design%2C%20member%20profiles%20display%2C%20clean%20card-based%20layout%2C%20high-contrast%20dark%20theme&width=600&height=400&seq=feat1&orientation=landscape",
    },
    {
      icon: "ri-calendar-line",
      title: "Class Scheduling",
      description:
        "Automated bookings, instructor assignment, waitlists, and capacity optimization.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Sleek%20dark%20fitness%20class%20scheduling%20interface%20with%20red%20accents%20and%20black%20background%2C%20modern%20calendar%20design%2C%20professional%20booking%20system%20UI%2C%20clean%20card-based%20layout&width=600&height=400&seq=feat3&orientation=landscape",
    },
    {
      icon: "ri-bar-chart-line",
      title: "Analytics & Reports",
      description:
        "Real-time revenue, retention insights, and predictive business intelligence.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Professional%20dark%20analytics%20dashboard%20with%20red%20data%20visualization%20and%20black%20background%2C%20modern%20business%20intelligence%20interface%2C%20sleek%20charts%20and%20graphs%2C%20premium%20SaaS%20design&width=600&height=400&seq=feat4&orientation=landscape",
    },
    {
      icon: "ri-smartphone-line",
      title: "Mobile App",
      description:
        "Native iOS/Android for members and staff with push notifications and offline support.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Modern%20dark%20mobile%20fitness%20app%20interface%20with%20red%20accents%20and%20black%20theme%2C%20sleek%20smartphone%20UI%20design%2C%20professional%20mobile%20application%2C%20premium%20dark%20design&width=600&height=400&seq=feat5&orientation=landscape",
    },
    {
      icon: "ri-secure-payment-line",
      title: "Payment Processing",
      description:
        "Secure billing, renewals, invoices, and financial reporting with gateways.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Professional%20dark%20payment%20processing%20interface%20with%20red%20security%20elements%20and%20black%20background%2C%20modern%20financial%20dashboard%2C%20secure%20billing%20system%20UI%2C%20premium%20fintech%20design&width=600&height=400&seq=feat6&orientation=landscape",
    },
    {
      icon: "ri-settings-line",
      title: "Equipment Tracking",
      description:
        "Maintenance schedules, usage analytics, and inventory management.",
      color: "red",
      image:
        "https://readdy.ai/api/search-image?query=Dark%20modern%20equipment%20tracking%20dashboard%20with%20red%20accents%20and%20black%20theme%2C%20maintenance%20and%20inventory%20analytics%20UI%2C%20premium%20SaaS%20design&width=600&height=400&seq=feat7&orientation=landscape",
    },
  ];

  const gradientFor = (color: string) =>
    color === "red"
      ? "from-red-600/20 to-red-800/10"
      : "from-red-500/20 to-red-600/10";

  return (
    <section
      id="features"
      ref={ref}
      className="py-10 sm:py-24 lg:py-32 bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 relative overflow-hidden scroll-offset"
    >
      {/* Enhanced Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-red-900/10 via-transparent to-red-800/5"></div>
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-red-500/8 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-red-600/6 rounded-full blur-3xl animate-pulse delay-500"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial from-red-500/3 to-transparent rounded-full"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-12 sm:mb-16 lg:mb-20"
        >
          <div className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-4 sm:mb-6">
            <span className="text-red-400 text-xs sm:text-sm font-medium uppercase tracking-wider">
              Core Features
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight px-4">
            Everything You Need to {" "}

            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Scale Your Gym
            </span>
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto px-4">
            Powerful tools designed for modern fitness businesses. From member
            management to advanced analytics.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -10, transition: { duration: 0.2 } }}
              className="group relative bg-gray-800/40 backdrop-blur-sm border border-gray-700/50 hover:border-red-500/30 rounded-2xl overflow-hidden transition-all duration-300"
            >
              {/* Image */}
              <div className="h-40 sm:h-48 overflow-hidden relative">
                <img
                  src={feature.image}
                  alt={feature.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${gradientFor(
                    feature.color
                  )} group-hover:opacity-80 transition-opacity duration-300`}
                />
                {/* Icon */}
                <div className="absolute top-4 sm:top-6 left-4 sm:left-6">
                  <div className="w-10 sm:w-12 h-10 sm:h-12 bg-gray-900/80 backdrop-blur-sm border border-red-500/30 rounded-xl flex items-center justify-center group-hover:border-red-500/60 transition-colors duration-300">
                    <i
                      className={`${feature.icon} text-lg sm:text-xl text-red-400 group-hover:text-red-300 transition-colors duration-300`}
                    />
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-4 sm:p-6">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3 group-hover:text-red-400 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>

              {/* Hover Border Accent */}
              <div className="absolute inset-0 border-2 border-transparent group-hover:border-red-500/20 rounded-2xl transition-colors duration-300 pointer-events-none" />
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-center mt-12 sm:mt-16 lg:mt-20 px-4"
        >
          <Link href="#features">
            <motion.div
              whileHover={{
                scale: 1.05,
                boxShadow: "0 20px 40px rgba(239, 68, 68, 0.3)",
              }}
              whileTap={{ scale: 0.95 }}
              className="inline-block bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-8 sm:px-10 py-3 sm:py-4 rounded-xl text-base sm:text-lg font-bold transition-all duration-300 shadow-xl whitespace-nowrap cursor-pointer"
            >
              Explore All Features
              <i className="ri-arrow-right-line ml-2" />
            </motion.div>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
