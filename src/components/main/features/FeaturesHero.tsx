'use client';

import { motion } from 'framer-motion';

export default function FeaturesHero() {
    return (
        <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden pt-20">
            {/* Background Image with Overlay */}
            <div className="absolute inset-0">
                <img
                    src="https://readdy.ai/api/search-image?query=Modern%20high-tech%20gym%20interior%20with%20sophisticated%20equipment%20and%20digital%20displays%20showing%20advanced%20fitness%20technology%2C%20sleek%20contemporary%20design%20with%20red%20accent%20lighting%2C%20professional%20fitness%20center%20with%20smart%20devices%20and%20monitoring%20systems%2C%20dramatic%20lighting%20with%20deep%20shadows&width=1920&height=1080&seq=features-hero-bg&orientation=landscape"
                    alt="Advanced Gym Technology"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-gray-950/95 via-gray-950/80 to-gray-950"></div>
            </div>

            {/* Animated Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-600/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
            </div>

            {/* Content */}
            <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
                {/* Badge */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="inline-flex items-center px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-8"
                >
                    <span className="w-2 h-2 bg-red-500 rounded-full mr-3 animate-pulse"></span>
                    <span className="text-red-400 text-sm font-medium">14+ POWERFUL FEATURES</span>
                </motion.div>

                {/* Main Heading */}
                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="text-5xl md:text-6xl lg:text-7xl font-black text-white mb-6 leading-tight"
                >
                    Everything You Need to
                    <br />
                    <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
                        Run Your Gym
                    </span>
                </motion.h1>

                {/* Subtitle */}
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="text-xl text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed"
                >
                    From member management to financial tracking, our comprehensive platform provides all the tools you need to manage, grow, and scale your fitness business.
                </motion.p>

                {/* Stats */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, delay: 0.6 }}
                    className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto"
                >
                    {[
                        { number: "14+", label: "Features" },
                        { number: "24/7", label: "Support" },
                        { number: "100%", label: "Secure" },
                        { number: "∞", label: "Scalability" }
                    ].map((stat, index) => (
                        <div
                            key={index}
                            className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6 hover:border-red-500/30 transition-all duration-300"
                        >
                            <div className="text-3xl md:text-4xl font-black text-red-500 mb-2">
                                {stat.number}
                            </div>
                            <div className="text-gray-400 font-medium text-sm">
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}
