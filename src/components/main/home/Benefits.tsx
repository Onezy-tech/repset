"use client";

import { motion, useInView, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";

// Role-based feature data structure matching UnifiedSidebar navigation
interface FeatureItem {
  label: string;
  description: string;
  isComing?: boolean;
}

interface FeatureGroup {
  label: string;
  items: FeatureItem[];
}

interface RoleFeatures {
  role: 'superadmin' | 'admin' | 'staff' | 'member';
  title: string;
  subtitle: string;
  icon: string;
  groups: FeatureGroup[];
  image: string;
  stats: { [key: string]: string };
  color: string;
}

export default function Benefits() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [activeTab, setActiveTab] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);

  const roleFeatures: RoleFeatures[] = [
    {
      role: 'admin',
      title: "Gym Admins",
      subtitle: "Business Management",
      icon: "ri-building-line",
      groups: [
        {
          label: "Management",
          items: [
            { label: "Dashboard", description: "Comprehensive gym overview and key metrics" },
            { label: "Members", description: "Manage member profiles and memberships" },
            { label: "Staff", description: "Handle staff scheduling and performance" },
            { label: "Plans", description: "Create and manage membership plans" },
          ],
        },
        {
          label: "Class & Sessions",
          items: [
            { label: "Class Management", description: "Organize and manage fitness classes", isComing: true },
            { label: "Class Schedule", description: "Schedule and coordinate class timetables", isComing: true },
            { label: "Instructors", description: "Manage instructor profiles and assignments", isComing: true },
            { label: "Class Attendance", description: "Track and analyze class participation", isComing: true },
          ],
        },
        {
          label: "Insights & Reporting",
          items: [
            { label: "Engagement Reports", description: "Analyze member engagement patterns", isComing: true },
            { label: "Financial Reports", description: "Track revenue and financial performance", isComing: true },
            { label: "Member Retention", description: "Monitor and improve member retention", isComing: true },
            { label: "Multi-Gym Insights", description: "Compare performance across locations", isComing: true },
          ],
        },
      ],
      image: "https://readdy.ai/api/search-image?query=Professional%20gym%20owner%20using%20modern%20dark%20business%20dashboard%20with%20red%20accent%20elements%20and%20black%20background%2C%20executive%20managing%20fitness%20business%2C%20sleek%20corporate%20SaaS%20environment%2C%20success%20and%20leadership%20theme&width=800&height=600&seq=admin&orientation=landscape",
      stats: { revenue: "+45%", efficiency: "+60%", retention: "+35%" },
      color: "red",
    },
    {
      role: 'staff',
      title: "Staff Members",
      subtitle: "Daily Operations",
      icon: "ri-user-star-line",
      groups: [
        {
          label: "Daily Operations",
          items: [
            { label: "Attendance", description: "Track member check-ins and facility usage" },
          ],
        },
        {
          label: "Personal",
          items: [
            { label: "Salary", description: "View salary information and payment history" },
            { label: "Profile", description: "Manage personal profile and preferences" },
            { label: "Personal Training Plans", description: "Access personalized fitness programs", isComing: true },
          ],
        },
        {
          label: "Tools & Scheduling",
          items: [
            { label: "Shift Scheduler", description: "Manage work schedules and availability", isComing: true },
            { label: "Operational Checklists", description: "Daily task management and completion", isComing: true },
          ],
        },
      ],
      image: "https://readdy.ai/api/search-image?query=Professional%20gym%20staff%20members%20using%20modern%20dark%20interface%20tablets%20with%20red%20highlights%20and%20black%20theme%2C%20fitness%20trainers%20in%20premium%20gym%20environment%2C%20teamwork%20and%20efficiency%2C%20contemporary%20fitness%20center&width=800&height=600&seq=staff&orientation=landscape",
      stats: { productivity: "+50%", satisfaction: "+40%", efficiency: "+55%" },
      color: "red",
    },
    {
      role: 'member',
      title: "Members",
      subtitle: "Fitness Journey",
      icon: "ri-user-heart-line",
      groups: [
        {
          label: "My Fitness",
          items: [
            { label: "Dashboard", description: "Personal fitness overview and progress tracking" },
            { label: "Goals & Progress", description: "Set and track fitness goals and achievements", isComing: true },
            { label: "Social Feed", description: "Connect with other members and share progress", isComing: true },
            { label: "AI Coach", description: "Get personalized workout and nutrition guidance", isComing: true },
          ],
        },
        {
          label: "Gym Activities",
          items: [
            { label: "Measurements", description: "Track body measurements and fitness metrics" },
            { label: "Class Booking", description: "Book and manage fitness class reservations", isComing: true },
            { label: "Leaderboards", description: "Compete with other members in challenges", isComing: true },
          ],
        },
        {
          label: "Account",
          items: [
            { label: "Membership", description: "Manage membership details and billing" },
            { label: "Profile", description: "Update personal information and preferences" },
            { label: "Rewards & Challenges", description: "Participate in gym challenges and earn rewards", isComing: true },
            { label: "Mobile App Links", description: "Access mobile app features and downloads", isComing: true },
          ],
        },
      ],
      image: "https://readdy.ai/api/search-image?query=Diverse%20gym%20members%20using%20modern%20fitness%20technology%20with%20dark%20interfaces%20and%20red%20accents%2C%20people%20exercising%20with%20smart%20devices%20and%20black-themed%20apps%2C%20premium%20fitness%20experience%2C%20member%20engagement&width=800&height=600&seq=member&orientation=landscape",
      stats: { engagement: "+65%", retention: "+42%", satisfaction: "+58%" },
      color: "red",
    },
  ];

  return (
    <section
      id="benefits"
      ref={ref}
      className="py-16 sm:py-24 lg:py-32 bg-gradient-to-br from-gray-950 via-gray-900 to-black relative overflow-hidden scroll-offset"
    >
      {/* Enhanced Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-red-900/10 via-transparent to-red-800/5"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-600/8 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-red-500/5 to-transparent rounded-full"></div>
      </div>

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

        {/* Enhanced Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-wrap justify-center gap-3 sm:gap-4 mb-12 sm:mb-16 px-4"
        >
          {roleFeatures.map((roleFeature, index) => (
            <motion.button
              key={index}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(index)}
              className={`group relative px-4 sm:px-6 lg:px-8 py-3 sm:py-4 rounded-xl transition-all duration-300 border-2 w-full md:w-auto ${activeTab === index
                ? "bg-red-500/10 border-red-500 text-white"
                : "bg-gray-800/40 border-gray-700 text-gray-400 hover:border-red-500/50 hover:text-red-400"
                }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 justify-center md:justify-start">
                <i className={`${roleFeature.icon} text-lg sm:text-xl`}></i>
                <div className="text-left">
                  <div className="font-bold text-sm sm:text-base">
                    {roleFeature.title}
                  </div>
                  <div className="text-xs sm:text-sm opacity-75">
                    {roleFeature.subtitle}
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </motion.div>

        {/* Enhanced Active Benefit Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center"
        >
          {/* Enhanced Content Section */}
          <div className="order-2 lg:order-1 px-4 space-y-6 flex flex-col justify-center">
            {/* Role Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-4"
            >
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                  <i className={`${roleFeatures[activeTab]?.icon} text-xl text-white`}></i>
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white">
                    {roleFeatures[activeTab]?.title}
                  </h3>
                  <p className="text-red-400 text-lg font-medium">
                    {roleFeatures[activeTab]?.subtitle}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Enhanced Feature Groups */}
            <div className="space-y-8">
              {roleFeatures[activeTab]?.groups?.map((group, groupIndex) => (
                <motion.div
                  key={group.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + (0.1 * groupIndex) }}
                  className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6 hover:border-red-500/30 transition-all duration-300"
                >
                  {/* Enhanced Group Header */}
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    </div>
                    <h4 className="text-sm font-bold text-red-400 uppercase tracking-wider">
                      {group.label}
                    </h4>
                  </div>

                  {/* Enhanced Group Features */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {group.items.map((item, itemIndex) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * itemIndex }}
                        className="flex items-start gap-3 p-3 rounded-lg bg-gray-900/30 hover:bg-gray-800/40 border border-gray-700/30 hover:border-red-500/30 group transition-all duration-300"
                      >
                        <div className="w-6 h-6 bg-red-500/20 rounded-lg flex items-center justify-center mt-0.5 flex-shrink-0">
                          <i className="ri-check-line text-red-400 text-sm"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-white group-hover:text-red-300 transition-colors duration-200 truncate">
                              {item.label}
                            </p>
                            {item.isComing && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 whitespace-nowrap">
                                Coming Soon
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors duration-200 line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Enhanced Image Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="order-1 lg:order-2 relative px-4 flex items-center justify-center"
          >
            <div className="relative overflow-hidden rounded-3xl group shadow-2xl">
              <img
                src={roleFeatures[activeTab]?.image}
                alt={roleFeatures[activeTab]?.title}
                className="w-full h-[400px] sm:h-[450px] lg:h-[520px] object-cover transition-transform duration-700 group-hover:scale-105"
              />

              {/* Enhanced Gradients */}
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-gray-900/20 to-transparent"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/15 via-transparent to-red-600/10"></div>

              {/* Floating Stats Cards */}
              <div className="absolute top-6 left-6 right-6 flex justify-between">
                <div className="bg-gray-900/90 backdrop-blur-sm border border-red-500/30 rounded-xl px-4 py-2">
                  <div className="text-red-400 text-xs font-medium uppercase tracking-wider">Active Users</div>
                  <div className="text-white text-lg font-bold">2.5K+</div>
                </div>
                <div className="bg-gray-900/90 backdrop-blur-sm border border-red-500/30 rounded-xl px-4 py-2">
                  <div className="text-red-400 text-xs font-medium uppercase tracking-wider">Success Rate</div>
                  <div className="text-white text-lg font-bold">98%</div>
                </div>
              </div>

              {/* Role Icon */}
              <div className="absolute bottom-6 right-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <i
                    className={`${roleFeatures[activeTab]?.icon} text-2xl text-white`}
                  ></i>
                </div>
              </div>

              {/* Bottom Info Bar */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-gray-900/95 to-transparent p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-bold text-lg">{roleFeatures[activeTab]?.title}</h4>
                    <p className="text-red-400 text-sm">{roleFeatures[activeTab]?.subtitle}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-white text-sm font-medium">Platform Usage</div>
                    <div className="text-red-400 text-xs">24/7 Active</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
