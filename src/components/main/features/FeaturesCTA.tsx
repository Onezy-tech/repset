'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

export default function FeaturesCTA() {
    return (
        <section className="py-24 bg-gradient-to-b from-gray-950 to-black relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-600/10 rounded-full blur-3xl animate-pulse"></div>
            </div>

            <div className="max-w-7xl mx-auto px-6 relative">
                {/* Main CTA */}
                <div className="text-center mb-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="inline-flex items-center px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-6"
                    >
                        <span className="w-2 h-2 bg-red-500 rounded-full mr-3 animate-pulse"></span>
                        <span className="text-red-400 text-sm font-medium">START YOUR FREE TRIAL</span>
                    </motion.div>

                    <motion.h2
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6"
                    >
                        Transform Your Gym
                        <br />
                        <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
                            Management Today
                        </span>
                    </motion.h2>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="text-xl text-gray-400 mb-12 max-w-3xl mx-auto"
                    >
                        Join thousands of gyms worldwide using our platform to streamline operations and grow their business.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="flex flex-col sm:flex-row gap-4 justify-center items-center"
                    >
                        <Link
                            href="/pricing"
                            className="group bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-10 py-4 rounded-xl text-lg font-bold transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-red-600/40 hover:scale-105 flex items-center gap-2 whitespace-nowrap"
                        >
                            Start Free Trial
                            <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform duration-200"></i>
                        </Link>
                        <Link
                            href="/pricing"
                            className="group text-gray-300 hover:text-white px-8 py-4 rounded-xl border border-gray-700 hover:border-red-500/50 transition-all duration-300 flex items-center gap-2 whitespace-nowrap"
                        >
                            View Pricing
                            <i className="ri-price-tag-3-line"></i>
                        </Link>
                    </motion.div>
                </div>

                {/* Trust Indicators */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, delay: 0.8 }}
                    className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto"
                >
                    {[
                        {
                            icon: 'ri-shield-check-line',
                            title: 'Secure & Reliable',
                            description: 'Enterprise-grade security with 99.9% uptime guarantee'
                        },
                        {
                            icon: 'ri-customer-service-2-line',
                            title: '24/7 Support',
                            description: 'Expert support team available around the clock'
                        },
                        {
                            icon: 'ri-rocket-line',
                            title: 'Quick Setup',
                            description: 'Get started in minutes with easy onboarding'
                        }
                    ].map((item, index) => (
                        <div
                            key={index}
                            className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-2xl p-8 text-center hover:border-red-500/30 transition-all duration-300"
                        >
                            <div className="w-16 h-16 mx-auto mb-4 bg-red-500/10 rounded-2xl flex items-center justify-center">
                                <i className={`${item.icon} text-3xl text-red-500`}></i>
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                            <p className="text-gray-400 text-sm">{item.description}</p>
                        </div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}
