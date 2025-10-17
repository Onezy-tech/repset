"use client";

import { motion } from "framer-motion";

export default function Contact() {
    const contactInfo = [
        {
            icon: "ri-mail-line",
            title: "Email Us",
            description: "For general inquiries and support",
            value: "repset.onezy@gmail.com",
            action: "mailto:repset.onezy@gmail.com"
        },
        {
            icon: "ri-time-line",
            title: "Response Time",
            description: "We typically respond within",
            value: "24 hours",
            action: null
        },
        {
            icon: "ri-customer-service-line",
            title: "Support",
            description: "Get help with your account",
            value: "Help Center",
            action: "mailto:repset.onezy@gmail.com?subject=Support Request"
        }
    ];

    return (
        <section id="contact" className="py-20 sm:py-32 bg-gradient-to-tl from-black via-gray-950 to-gray-900 relative overflow-hidden scroll-offset">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-tl from-red-900/8 via-transparent to-red-800/4"></div>
                <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-red-500/6 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-red-600/4 rounded-full blur-3xl animate-pulse delay-500"></div>
            </div>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
                        Get in{" "}
                        <span className="bg-gradient-to-r from-red-500 to-red-600 bg-clip-text text-transparent">
                            Touch
                        </span>
                    </h2>
                    <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
                        Have questions about RepSet? We'd love to hear from you.
                        Send us a message and we'll respond as soon as possible.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                    {contactInfo.map((info, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            className="bg-gray-800/30 border border-gray-700/50 rounded-2xl p-8 text-center hover:bg-gray-800/50 transition-all duration-300"
                        >
                            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <i className={`${info.icon} text-white text-2xl`}></i>
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">{info.title}</h3>
                            <p className="text-gray-400 mb-4">{info.description}</p>
                            {info.action ? (
                                <a
                                    href={info.action}
                                    className="text-red-400 hover:text-red-300 font-medium transition-colors"
                                >
                                    {info.value}
                                </a>
                            ) : (
                                <span className="text-red-400 font-medium">{info.value}</span>
                            )}
                        </motion.div>
                    ))}
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center"
                >
                    <div className="bg-gradient-to-r from-red-500/10 to-red-600/10 border border-red-500/20 rounded-2xl p-8 max-w-2xl mx-auto">
                        <h3 className="text-2xl font-bold text-white mb-4">Ready to Get Started?</h3>
                        <p className="text-gray-300 mb-6">
                            Contact us today to learn more about how RepSet can transform your fitness business.
                        </p>
                        <motion.a
                            href="mailto:repset.onezy@gmail.com?subject=RepSet Inquiry"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="inline-flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-8 py-4 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl"
                        >
                            <i className="ri-mail-line text-xl"></i>
                            Contact Us
                        </motion.a>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}