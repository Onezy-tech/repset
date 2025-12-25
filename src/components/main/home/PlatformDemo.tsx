'use client';

import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

export default function PlatformDemo() {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-100px" });
    const [activeTab, setActiveTab] = useState('admin');
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const tabs = [
        {
            id: 'admin',
            label: 'Admin Dashboard',
            icon: 'ri-dashboard-line',
            description: 'Complete gym management and analytics',
            images: [
                'https://readdy.ai/api/search-image?query=Professional%20dark%20gym%20admin%20dashboard%20interface%20with%20red%20accents%20and%20black%20background%20showing%20analytics%20charts%20revenue%20graphs%20member%20statistics%20and%20management%20controls%20modern%20SaaS%20design%20clean%20card-based%20layout%20high-contrast%20dark%20theme%20with%20data%20visualization&width=1200&height=700&seq=demo-admin-1&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20themed%20gym%20management%20dashboard%20showing%20member%20directory%20with%20profile%20cards%20attendance%20tracking%20and%20membership%20status%20modern%20admin%20interface%20with%20red%20highlights%20black%20background%20clean%20data%20tables%20and%20search%20filters&width=1200&height=700&seq=demo-admin-2&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Gym%20admin%20analytics%20dashboard%20with%20dark%20theme%20showing%20revenue%20charts%20financial%20reports%20payment%20tracking%20and%20subscription%20metrics%20red%20accent%20colors%20black%20background%20professional%20SaaS%20interface%20with%20graphs%20and%20statistics&width=1200&height=700&seq=demo-admin-3&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20gym%20admin%20staff%20management%20interface%20showing%20employee%20schedules%20shift%20planning%20salary%20tracking%20and%20performance%20metrics%20modern%20dashboard%20with%20red%20accents%20black%20theme%20clean%20card%20layout&width=1200&height=700&seq=demo-admin-4&orientation=landscape'
            ]
        },
        {
            id: 'staff',
            label: 'Staff Portal',
            icon: 'ri-user-star-line',
            description: 'Attendance tracking and class management',
            images: [
                'https://readdy.ai/api/search-image?query=Modern%20dark%20staff%20portal%20interface%20with%20red%20highlights%20and%20black%20theme%20showing%20attendance%20tracking%20class%20schedules%20shift%20management%20and%20member%20check-in%20system%20professional%20dashboard%20design%20premium%20SaaS%20aesthetic%20clean%20layout&width=1200&height=700&seq=demo-staff-1&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20themed%20staff%20dashboard%20showing%20class%20schedule%20calendar%20with%20booking%20system%20instructor%20assignments%20and%20capacity%20tracking%20red%20accents%20black%20background%20modern%20fitness%20management%20interface&width=1200&height=700&seq=demo-staff-2&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Staff%20attendance%20portal%20with%20dark%20theme%20showing%20check-in%20check-out%20system%20live%20gym%20capacity%20member%20attendance%20logs%20and%20real-time%20tracking%20red%20highlights%20black%20background%20professional%20interface&width=1200&height=700&seq=demo-staff-3&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20staff%20profile%20dashboard%20showing%20personal%20schedule%20performance%20metrics%20salary%20information%20and%20work%20history%20modern%20interface%20with%20red%20accents%20black%20theme%20clean%20card%20design&width=1200&height=700&seq=demo-staff-4&orientation=landscape'
            ]
        },
        {
            id: 'member',
            label: 'Member App',
            icon: 'ri-user-heart-line',
            description: 'Workout tracking and progress monitoring',
            images: [
                'https://readdy.ai/api/search-image?query=Sleek%20dark%20member%20fitness%20app%20interface%20with%20red%20accents%20and%20black%20background%20displaying%20workout%20routines%20progress%20charts%20diet%20plans%20and%20exercise%20tracking%20modern%20mobile-first%20design%20premium%20fitness%20app%20aesthetic&width=1200&height=700&seq=demo-member-1&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20themed%20fitness%20member%20dashboard%20showing%20exercise%20library%20with%20detailed%20workout%20instructions%20video%20demonstrations%20and%20muscle%20group%20targeting%20red%20highlights%20black%20background%20modern%20app%20design&width=1200&height=700&seq=demo-member-2&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Member%20progress%20tracking%20interface%20with%20dark%20theme%20showing%20body%20measurements%20weight%20charts%20progress%20photos%20and%20fitness%20goals%20red%20accents%20black%20background%20premium%20fitness%20app%20aesthetic&width=1200&height=700&seq=demo-member-3&orientation=landscape',
                'https://readdy.ai/api/search-image?query=Dark%20member%20nutrition%20dashboard%20showing%20meal%20plans%20calorie%20tracking%20macros%20breakdown%20and%20diet%20goals%20modern%20fitness%20app%20with%20red%20highlights%20black%20theme%20clean%20food%20diary%20interface&width=1200&height=700&seq=demo-member-4&orientation=landscape'
            ]
        }
    ];

    const features = [
        {
            icon: 'ri-bar-chart-box-line',
            title: 'Real-time Analytics',
            description: 'Track revenue, attendance, and growth metrics instantly'
        },
        {
            icon: 'ri-calendar-check-line',
            title: 'Smart Scheduling',
            description: 'Automated class booking and staff shift management'
        },
        {
            icon: 'ri-smartphone-line',
            title: 'Mobile-First Design',
            description: 'Access everything from any device, anywhere'
        },
        {
            icon: 'ri-shield-check-line',
            title: 'Secure & Reliable',
            description: '99.9% uptime with enterprise-grade security'
        }
    ];

    useEffect(() => {
        setCurrentImageIndex(0);
    }, [activeTab]);

    useEffect(() => {
        const currentTab = tabs.find(t => t.id === activeTab);
        if (!currentTab) return;

        const interval = setInterval(() => {
            setCurrentImageIndex((prev) => (prev + 1) % currentTab.images.length);
        }, 3000);

        return () => clearInterval(interval);
    }, [activeTab]);

    const currentTab = tabs.find(t => t.id === activeTab);

    return (
        <section ref={ref} className="py-16 sm:py-24 lg:py-32 bg-gray-950 relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-500/5 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-red-600/5 rounded-full blur-3xl"></div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8 }}
                    className="text-center mb-12 sm:mb-16"
                >
                    <div className="inline-flex items-center px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-6">
                        <i className="ri-computer-line text-red-400 mr-2"></i>
                        <span className="text-red-400 text-sm font-medium uppercase tracking-wider">Platform Demo</span>
                    </div>
                    <h2 className="text-3xl flex gap-5 justify-center sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
                        Explore Our<br />
                        <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">Platform</span>
                    </h2>
                    <p className="text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto">
                        See how RepSet transforms gym management with powerful tools for admins, staff, and members
                    </p>
                </motion.div>

                {/* Tab Navigation */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="flex flex-col sm:flex-row justify-center gap-4 mb-12"
                >
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`group relative px-6 py-4 rounded-xl transition-all duration-300 whitespace-nowrap ${activeTab === tab.id
                                ? 'bg-red-500/20 border-2 border-red-500/50'
                                : 'bg-gray-800/40 border-2 border-gray-700/50 hover:border-red-500/30'
                                }`}
                        >
                            <div className="flex items-center justify-center sm:justify-start">
                                <div
                                    className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 transition-colors duration-300 ${activeTab === tab.id
                                        ? 'bg-red-500/30'
                                        : 'bg-gray-700/50 group-hover:bg-red-500/20'
                                        }`}
                                >
                                    <i
                                        className={`${tab.icon} text-xl ${activeTab === tab.id ? 'text-red-400' : 'text-gray-400 group-hover:text-red-400'
                                            }`}
                                    ></i>
                                </div>
                                <div className="text-left">
                                    <div
                                        className={`font-bold text-sm sm:text-base ${activeTab === tab.id ? 'text-white' : 'text-gray-300 group-hover:text-white'
                                            }`}
                                    >
                                        {tab.label}
                                    </div>
                                    <div className="text-xs text-gray-500 hidden sm:block">{tab.description}</div>
                                </div>
                            </div>
                        </button>
                    ))}
                </motion.div>

                {/* Demo Display */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="relative"
                >
                    {/* Browser Window Frame */}
                    <div className="bg-gray-800/60 backdrop-blur-sm border border-gray-700/50 rounded-2xl overflow-hidden shadow-2xl">
                        {/* Browser Header */}
                        <div className="bg-gray-900/80 border-b border-gray-700/50 px-4 py-3 flex items-center">
                            <div className="flex gap-2 mr-4">
                                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                            </div>
                            <div className="flex-1 bg-gray-800/60 rounded-lg px-4 py-1.5 flex items-center">
                                <i className="ri-lock-line text-green-400 text-sm mr-2"></i>
                                <span className="text-gray-400 text-sm">repset.app/{activeTab}</span>
                            </div>
                        </div>

                        {/* Demo Image Carousel */}
                        <div className="relative aspect-video bg-gray-900">
                            {currentTab && currentTab.images.map((image, index) => (
                                <motion.div
                                    key={`${activeTab}-${index}`}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: currentImageIndex === index ? 1 : 0 }}
                                    transition={{ duration: 0.5 }}
                                    className={`absolute inset-0 ${currentImageIndex === index ? 'z-10' : 'z-0'}`}
                                >
                                    <img
                                        src={image}
                                        alt={`${currentTab.label} - View ${index + 1}`}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-gray-900/50 to-transparent"></div>
                                </motion.div>
                            ))}

                            {/* Image Indicators */}
                            <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 flex gap-2 z-20">
                                {currentTab && currentTab.images.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrentImageIndex(index)}
                                        className={`transition-all duration-300 rounded-full ${currentImageIndex === index
                                            ? 'w-8 h-2 bg-red-500'
                                            : 'w-2 h-2 bg-gray-600 hover:bg-gray-500'
                                            }`}
                                    />
                                ))}
                            </div>

                            {/* Floating Feature Cards */}
                            <div className="absolute bottom-4 left-4 right-4 flex gap-2 overflow-x-auto pb-2 z-20">
                                <motion.div
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.6 }}
                                    className="bg-gray-900/80 backdrop-blur-sm border border-red-500/30 rounded-lg px-4 py-2 flex items-center gap-2 whitespace-nowrap"
                                >
                                    <i className="ri-check-line text-green-400"></i>
                                    <span className="text-white text-sm font-medium">Live Demo</span>
                                </motion.div>
                                <motion.div
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.7 }}
                                    className="bg-gray-900/80 backdrop-blur-sm border border-gray-700/50 rounded-lg px-4 py-2 flex items-center gap-2 whitespace-nowrap"
                                >
                                    <i className="ri-eye-line text-red-400"></i>
                                    <span className="text-gray-300 text-sm">Interactive Preview</span>
                                </motion.div>
                            </div>

                            {/* Navigation Arrows */}
                            <button
                                onClick={() =>
                                    setCurrentImageIndex(
                                        (prev) => (prev - 1 + (currentTab?.images.length || 0)) % (currentTab?.images.length || 1)
                                    )
                                }
                                className="absolute left-4 top-1/2 transform -translate-y-1/2 z-20 w-10 h-10 bg-gray-900/80 backdrop-blur-sm border border-gray-700/50 rounded-full flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/50 transition-all duration-300 group"
                            >
                                <i className="ri-arrow-left-s-line text-xl text-gray-400 group-hover:text-red-400"></i>
                            </button>
                            <button
                                onClick={() => setCurrentImageIndex((prev) => (prev + 1) % (currentTab?.images.length || 1))}
                                className="absolute right-4 top-1/2 transform -translate-y-1/2 z-20 w-10 h-10 bg-gray-900/80 backdrop-blur-sm border border-gray-700/50 rounded-full flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/50 transition-all duration-300 group"
                            >
                                <i className="ri-arrow-right-s-line text-xl text-gray-400 group-hover:text-red-400"></i>
                            </button>
                        </div>
                    </div>
                </motion.div>

                {/* Feature Grid */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, delay: 0.6 }}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12 sm:mt-16"
                >
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.7 + index * 0.1 }}
                            className="bg-gray-800/40 backdrop-blur-sm border border-gray-700/50 hover:border-red-500/30 rounded-xl p-6 transition-all duration-300 group"
                        >
                            <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-red-500/20 transition-colors duration-300">
                                <i className={`${feature.icon} text-2xl text-red-400`}></i>
                            </div>
                            <h3 className="text-white font-bold text-lg mb-2 group-hover:text-red-400 transition-colors duration-300">
                                {feature.title}
                            </h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
                        </motion.div>
                    ))}
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, delay: 1 }}
                    className="text-center mt-12 sm:mt-16"
                >
                    <motion.button
                        whileHover={{
                            scale: 1.05,
                            boxShadow: "0 20px 40px rgba(239, 68, 68, 0.3)"
                        }}
                        whileTap={{ scale: 0.95 }}
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-10 py-4 rounded-xl text-lg font-bold transition-all duration-300 shadow-xl whitespace-nowrap"
                    >
                        Try Interactive Demo
                        <i className="ri-arrow-right-line ml-2"></i>
                    </motion.button>
                    <p className="text-gray-500 text-sm mt-4">
                        No credit card required • Full access • 14-day free trial
                    </p>
                </motion.div>
            </div>
        </section>
    );
}
