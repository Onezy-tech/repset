"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useInView, useScroll, useTransform } from "framer-motion";

export default function Benefits() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [activeTab, setActiveTab] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);

  const benefits = [
    {
      title: "Gym Owners",
      subtitle: "Scale & Optimize",
      icon: "ri-building-line",
      features: [
        "Multi-location management from unified dashboard",
        "Real-time revenue tracking and analytics",
        "Automated billing and subscription management",
        "Staff performance monitoring and insights",
        "Member retention prediction and optimization",
        "Comprehensive business intelligence reporting",
      ],
      image:
        "https://readdy.ai/api/search-image?query=Professional%20gym%20owner%20using%20modern%20dark%20business%20dashboard%20with%20red%20accent%20elements%20and%20black%20background%2C%20executive%20managing%20fitness%20business%2C%20sleek%20corporate%20SaaS%20environment%2C%20success%20and%20leadership%20theme&width=800&height=600&seq=owner&orientation=landscape",
      stats: { revenue: "+45%", efficiency: "+60%", retention: "+35%" },
      color: "red",
    },
    {
      title: "Staff Members",
      subtitle: "Streamline Operations",
      icon: "ri-user-star-line",
      features: [
        "Intuitive check-in/check-out workflows",
        "Smart class scheduling and management",
        "Mobile-first staff applications",
        "Real-time member communication hub",
        "Performance tracking and goal setting",
        "Integrated training and certification system",
      ],
      image:
        "https://readdy.ai/api/search-image?query=Professional%20gym%20staff%20members%20using%20modern%20dark%20interface%20tablets%20with%20red%20highlights%20and%20black%20theme%2C%20fitness%20trainers%20in%20premium%20gym%20environment%2C%20teamwork%20and%20efficiency%2C%20contemporary%20fitness%20center&width=800&height=600&seq=staff&orientation=landscape",
      stats: { productivity: "+50%", satisfaction: "+40%", efficiency: "+55%" },
      color: "red",
    },
    {
      title: "Members",
      subtitle: "Enhance Experience",
      icon: "ri-user-heart-line",
      features: [
        "Personalized fitness and nutrition tracking",
        "Seamless class booking and cancellation",
        "Progress visualization and goal achievements",
        "Social community and challenge features",
        "Mobile app with offline workout access",
        "Integrated payment and subscription control",
      ],
      image:
        "https://readdy.ai/api/search-image?query=Diverse%20gym%20members%20using%20modern%20fitness%20technology%20with%20dark%20interfaces%20and%20red%20accents%2C%20people%20exercising%20with%20smart%20devices%20and%20black-themed%20apps%2C%20premium%20fitness%20experience%2C%20member%20engagement&width=800&height=600&seq=member&orientation=landscape",
      stats: { engagement: "+65%", retention: "+42%", satisfaction: "+58%" },
      color: "red",
    },
  ];

  return (
    <section
      id="benefits"
      ref={ref}
      className="py-10 sm:py-24 lg:py-32 bg-gradient-to-b from-gray-900 via-gray-950 to-gray-900 relative overflow-hidden"
    >
      {/* Background Elements */}
      <motion.div style={{ y }} className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-600/5 rounded-full blur-3xl"></div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-6 sm:mb-16 lg:mb-20"
        >
          <div className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-4 sm:mb-6">
            <span className="text-red-400 text-xs sm:text-sm font-medium uppercase tracking-wider">
              Benefits for Everyone
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight px-4">
            Built for Your{" "}
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Entire Ecosystem
            </span>
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto px-4">
            Every stakeholder in your gym gets tools designed specifically for
            their needs. One platform, multiple perspectives, unified success.
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col md:flex-row justify-center gap-3 sm:gap-4 mb-6 sm:mb-16 px-4"
        >
          {benefits.map((benefit, index) => (
            <motion.button
              key={index}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab(index)}
              className={`group relative px-4 sm:px-6 lg:px-8 py-3 sm:py-4 rounded-xl transition-all duration-300 border-2 w-full md:w-auto ${
                activeTab === index
                  ? "bg-red-500/10 border-red-500 text-white"
                  : "bg-gray-800/40 border-gray-700 text-gray-400 hover:border-red-500/50 hover:text-red-400"
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 justify-center md:justify-start">
                <i className={`${benefit.icon} text-lg sm:text-xl`}></i>
                <div className="text-left">
                  <div className="font-bold text-sm sm:text-base">
                    {benefit.title}
                  </div>
                  <div className="text-xs sm:text-sm opacity-75">
                    {benefit.subtitle}
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </motion.div>

        {/* Active Benefit Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center"
        >
          {/* Content */}
          <div className="order-2 lg:order-1 px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6 sm:mb-8"
            >
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 sm:mb-4">
                {benefits[activeTab].title}
                <span className="text-red-500 block text-xl sm:text-2xl font-medium mt-2">
                  {benefits[activeTab].subtitle}
                </span>
              </h3>
            </motion.div>

            {/* Features List */}
            <div className="space-y-3 sm:space-y-4 mb-8 sm:mb-6">
              {benefits[activeTab].features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="flex items-start gap-3 sm:gap-4 group hover:translate-x-2 transition-transform duration-200"
                >
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 group-hover:scale-150 transition-transform duration-200 flex-shrink-0"></div>
                  <p className="text-sm sm:text-base text-gray-300 group-hover:text-white transition-colors duration-200">
                    {feature}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-3 gap-3 sm:gap-6"
            >
              {Object.entries(benefits[activeTab].stats).map(
                ([key, value], index) => (
                  <div
                    key={index}
                    className="bg-gray-800/40 backdrop-blur-sm border border-gray-700/50 rounded-xl p-3 sm:p-4 text-center hover:border-red-500/30 transition-colors duration-300"
                  >
                    <div className="text-xl sm:text-2xl lg:text-3xl font-black text-red-500 mb-1">
                      {value}
                    </div>
                    <div className="text-gray-400 text-xs sm:text-sm capitalize">
                      {key}
                    </div>
                  </div>
                )
              )}
            </motion.div>
          </div>

          {/* Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="order-1 lg:order-2 relative px-4"
          >
            <div className="relative overflow-hidden rounded-2xl group">
              <img
                src={benefits[activeTab].image}
                alt={benefits[activeTab].title}
                className="w-full h-80 sm:h-96 lg:h-[500px] object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 via-transparent to-transparent"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-transparent"></div>

              {/* Overlay Icon */}
              <div className="absolute top-4 sm:top-6 right-4 sm:right-6">
                <div className="w-12 sm:w-16 h-12 sm:h-16 bg-gray-900/80 backdrop-blur-sm border border-red-500/30 rounded-xl flex items-center justify-center">
                  <i
                    className={`${benefits[activeTab].icon} text-xl sm:text-2xl text-red-400`}
                  ></i>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
