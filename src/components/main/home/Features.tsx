"use client";

import { motion, useInView } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";

export default function Features() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = ['All', 'Management', 'Operations', 'Analytics', 'Technology'];

  const features = [
    {
      icon: 'ri-user-settings-line',
      title: 'Member Management',
      description: 'Complete member profiles, attendance tracking, and engagement analytics',
      category: 'Management',
      stats: { value: '10K+', label: 'Active Members' },
      image: 'https://readdy.ai/api/search-image?query=modern%20gym%20reception%20desk%20with%20digital%20check-in%20system%20staff%20helping%20members%20with%20tablets%20and%20touchscreens%20professional%20fitness%20center%20interior%20bright%20lighting%20clean%20minimalist%20design&width=800&height=400&seq=feat1&orientation=landscape'
    },
    {
      icon: 'ri-calendar-schedule-line',
      title: 'Class Scheduling',
      description: 'Automated class booking, waitlists, and instructor management',
      category: 'Operations',
      stats: { value: '500+', label: 'Classes/Month' },
      image: 'https://readdy.ai/api/search-image?query=digital%20class%20schedule%20display%20board%20in%20modern%20gym%20showing%20yoga%20pilates%20and%20fitness%20classes%20with%20booking%20system%20touchscreen%20interface%20clean%20professional%20fitness%20studio&width=800&height=400&seq=feat3&orientation=landscape'
    },
    {
      icon: 'ri-bar-chart-box-line',
      title: 'Advanced Analytics',
      description: 'Real-time insights into revenue, attendance, and member behavior',
      category: 'Analytics',
      stats: { value: '50+', label: 'Reports' },
      image: 'https://readdy.ai/api/search-image?query=modern%20business%20analytics%20dashboard%20on%20large%20screen%20showing%20colorful%20charts%20graphs%20and%20KPI%20metrics%20for%20gym%20management%20revenue%20attendance%20data%20professional%20office%20setting&width=800&height=400&seq=feat5&orientation=landscape'
    },
    {
      icon: 'ri-smartphone-line',
      title: 'Mobile App',
      description: 'Native iOS and Android apps for members and staff',
      category: 'Technology',
      stats: { value: '4.8★', label: 'App Rating' },
      image: 'https://readdy.ai/api/search-image?query=smartphone%20displaying%20modern%20fitness%20app%20interface%20with%20workout%20tracking%20class%20booking%20and%20progress%20charts%20clean%20UI%20design%20held%20in%20hand%20gym%20background%20professional%20product%20photography&width=800&height=400&seq=feat7&orientation=landscape'
    },
    {
      icon: 'ri-notification-3-line',
      title: 'Smart Notifications',
      description: 'Automated SMS, email, and push notifications for members',
      category: 'Technology',
      stats: { value: '99%', label: 'Delivery Rate' },
      image: 'https://readdy.ai/api/search-image?query=smartphone%20showing%20fitness%20app%20notifications%20for%20class%20reminders%20workout%20alerts%20and%20membership%20updates%20modern%20notification%20interface%20clean%20design%20gym%20background%20professional%20photography&width=800&height=400&seq=feat10&orientation=landscape'
    },
    {
      icon: 'ri-shield-check-line',
      title: 'Security & Access',
      description: 'Biometric access control, CCTV integration, and security logs',
      category: 'Technology',
      stats: { value: '100%', label: 'Secure' },
      image: 'https://readdy.ai/api/search-image?query=modern%20biometric%20fingerprint%20scanner%20and%20facial%20recognition%20access%20control%20system%20at%20gym%20entrance%20security%20technology%20professional%20installation%20clean%20design&width=800&height=400&seq=feat13&orientation=landscape'
    }
  ];

  const filteredFeatures = activeCategory === 'All'
    ? features
    : features.filter(f => f.category === activeCategory);

  return (
    <section
      id="features"
      ref={ref}
      className="relative py-16 bg-gray-950 overflow-hidden scroll-offset"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-900/10 via-gray-950 to-gray-950"></div>
      <div className="absolute top-20 left-10 w-72 h-72 bg-red-600/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-red-600/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-600/10 border border-red-600/20 rounded-full mb-4">
            <i className="ri-star-line text-red-500"></i>
            <span className="text-sm font-medium text-red-500">12+ POWERFUL FEATURES</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
            Everything You Need to<br />
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">Manage Your Gym</span>
          </h2>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Powerful tools designed to streamline operations and grow your fitness business
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-3 mb-10"
        >
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap ${activeCategory === category
                ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
            >
              {category}
            </button>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {filteredFeatures.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group relative bg-gradient-to-br from-white/5 to-white/[0.02] backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden hover:border-red-600/50 transition-all duration-500 hover:shadow-2xl hover:shadow-red-600/20 hover:-translate-y-1 cursor-pointer"
            >
              <div className="relative h-40 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/50 to-transparent z-10"></div>
                <img
                  src={feature.image}
                  alt={feature.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute top-3 left-3 px-3 py-1 bg-red-600/90 backdrop-blur-sm rounded-full z-20">
                  <span className="text-xs font-medium text-white">{feature.category}</span>
                </div>
                <div className="absolute top-3 right-3 w-10 h-10 bg-gray-950/80 backdrop-blur-sm rounded-full flex items-center justify-center z-20">
                  <i className={`${feature.icon} text-lg text-red-500`}></i>
                </div>
              </div>

              <div className="p-5">
                <h3 className="text-lg font-bold text-white mb-2 group-hover:text-red-500 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-400 mb-4 line-clamp-2">
                  {feature.description}
                </p>
                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div>
                    <div className="text-xl font-bold text-white">{feature.stats.value}</div>
                    <div className="text-xs text-gray-500">{feature.stats.label}</div>
                  </div>
                  <i className="ri-arrow-right-up-line text-xl text-gray-600 group-hover:text-red-500 transition-colors duration-300"></i>
                </div>
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-red-600/0 to-red-600/0 group-hover:from-red-600/5 group-hover:to-transparent transition-all duration-500 pointer-events-none"></div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center"
        >
          <Link
            href="/features"
            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold rounded-full hover:shadow-lg hover:shadow-red-600/50 transition-all duration-300 hover:scale-105 whitespace-nowrap"
          >
            View All Features
            <i className="ri-arrow-right-line text-lg"></i>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
