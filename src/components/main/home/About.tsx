"use client";

import { motion } from "framer-motion";

export default function About() {
    const features = [
        {
            icon: "ri-team-line",
            title: "For Fitness Businesses",
            description: "Complete gym management solution with member tracking, staff management, and business analytics."
        },
        {
            icon: "ri-user-line",
            title: "For Members",
            description: "Seamless fitness experience with class booking, progress tracking, and social features."
        },
        {
            icon: "ri-smartphone-line",
            title: "Mobile First",
            description: "Native mobile apps for iOS and Android, ensuring your gym is always accessible."
        },
        {
            icon: "ri-shield-check-line",
            title: "Secure & Reliable",
            description: "Enterprise-grade security with 99.9% uptime guarantee and data protection."
        }
    ];

    return (
        <section id="about" className="py-20 sm:py-32 bg-gradient-to-tr from-black via-gray-950 to-gray-900 relative overflow-hidden scroll-offset">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-tr from-red-900/6 via-transparent to-red-800/3"></div>
                <div className="absolute top-1/4 right-1/4 w-80 h-80 bg-red-500/8 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-red-600/6 rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
                        About{" "}
                        <span className="bg-gradient-to-r from-red-500 to-red-600 bg-clip-text text-transparent">
                            RepSet
                        </span>
                    </h2>
                    <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
                        RepSet is the complete gym management ecosystem that connects fitness businesses,
                        staff, and members in one powerful platform. We're revolutionizing how gyms operate
                        and how people experience fitness.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            className="bg-gray-800/30 border border-gray-700/50 rounded-2xl p-8 hover:bg-gray-800/50 transition-all duration-300"
                        >
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                                    <i className={`${feature.icon} text-white text-xl`}></i>
                                </div>
                                <h3 className="text-xl font-bold text-white">{feature.title}</h3>
                            </div>
                            <p className="text-gray-400 leading-relaxed">{feature.description}</p>
                        </motion.div>
                    ))}
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center bg-gradient-to-r from-red-500/10 to-red-600/10 border border-red-500/20 rounded-2xl p-8"
                >
                    <h3 className="text-2xl font-bold text-white mb-4">Our Mission</h3>
                    <p className="text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        To empower fitness businesses with the tools they need to succeed while creating
                        exceptional experiences for their members. We believe technology should enhance
                        human connections, not replace them.
                    </p>
                </motion.div>
            </div>
        </section>
    );
}