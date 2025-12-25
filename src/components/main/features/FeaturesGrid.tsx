'use client';

import { useState } from "react";


const categories = ['All', 'Management', 'Operations', 'Analytics', 'Technology', 'Finance'];

const features = [
    {
        id: 1,
        category: 'Management',
        icon: 'ri-user-settings-line',
        title: 'Member Management',
        description: 'Comprehensive member database with detailed profiles, attendance tracking, and automated communication tools.',
        image: 'https://readdy.ai/api/search-image?query=modern%20gym%20reception%20desk%20with%20digital%20check-in%20system%2C%20professional%20staff%20helping%20members%20with%20tablets%20and%20screens%20showing%20member%20profiles%2C%20bright%20clean%20fitness%20facility%20interior%2C%20high-tech%20membership%20management&width=800&height=600&seq=member-mgmt-001&orientation=landscape',
        benefits: [
            'Automated member onboarding',
            'Real-time attendance tracking',
            'Personalized member profiles',
            'Automated renewal reminders'
        ]
    },
    {
        id: 2,
        category: 'Management',
        icon: 'ri-team-line',
        title: 'Staff Management',
        description: 'Efficiently manage your team with role-based access, shift scheduling, and performance tracking.',
        image: 'https://readdy.ai/api/search-image?query=gym%20staff%20team%20meeting%20with%20trainers%20and%20managers%20around%20digital%20scheduling%20board%2C%20professional%20fitness%20instructors%20in%20branded%20uniforms%2C%20modern%20gym%20office%20with%20computers%20showing%20staff%20schedules%20and%20performance%20metrics&width=800&height=600&seq=staff-mgmt-002&orientation=landscape',
        benefits: [
            'Role-based permissions',
            'Shift scheduling automation',
            'Performance analytics',
            'Payroll integration'
        ]
    },
    {
        id: 3,
        category: 'Operations',
        icon: 'ri-calendar-check-line',
        title: 'Class Scheduling',
        description: 'Create and manage group fitness classes with automated booking, waitlists, and capacity management.',
        image: 'https://readdy.ai/api/search-image?query=large%20digital%20screen%20displaying%20colorful%20fitness%20class%20schedule%20with%20yoga%20spinning%20and%20HIIT%20classes%2C%20members%20booking%20classes%20on%20tablets%2C%20modern%20gym%20studio%20with%20exercise%20equipment%20in%20background&width=800&height=600&seq=class-schedule-003&orientation=landscape',
        benefits: [
            'Automated booking system',
            'Waitlist management',
            'Capacity tracking',
            'Instructor assignment'
        ]
    },
    {
        id: 4,
        category: 'Operations',
        icon: 'ri-qr-scan-2-line',
        title: 'Smart Check-In',
        description: 'Contactless check-in with QR codes, facial recognition, and real-time capacity monitoring.',
        image: 'https://readdy.ai/api/search-image?query=modern%20gym%20entrance%20with%20contactless%20QR%20code%20scanner%20and%20facial%20recognition%20system%2C%20member%20scanning%20phone%20at%20turnstile%20gate%2C%20digital%20display%20showing%20real-time%20gym%20capacity%2C%20sleek%20futuristic%20check-in%20technology&width=800&height=600&seq=checkin-004&orientation=landscape',
        benefits: [
            'QR code scanning',
            'Facial recognition',
            'Real-time capacity alerts',
            'Access control integration'
        ]
    },
    {
        id: 5,
        category: 'Analytics',
        icon: 'ri-line-chart-line',
        title: 'Advanced Analytics',
        description: 'Comprehensive business intelligence with revenue tracking, member insights, and predictive analytics.',
        image: 'https://readdy.ai/api/search-image?query=large%20wall-mounted%20dashboard%20displaying%20colorful%20business%20analytics%20charts%20and%20graphs%2C%20revenue%20trends%20member%20growth%20statistics%2C%20gym%20manager%20analyzing%20data%20on%20multiple%20screens%2C%20modern%20data%20visualization%20interface&width=800&height=600&seq=analytics-005&orientation=landscape',
        benefits: [
            'Revenue forecasting',
            'Member retention analysis',
            'Peak hours optimization',
            'Custom report builder'
        ]
    },
    {
        id: 6,
        category: 'Finance',
        icon: 'ri-bank-card-line',
        title: 'Payment Processing',
        description: 'Secure payment gateway with automated billing, invoicing, and multiple payment method support.',
        image: 'https://readdy.ai/api/search-image?query=secure%20payment%20terminal%20and%20mobile%20payment%20processing%20at%20gym%20reception%2C%20contactless%20credit%20card%20tap%2C%20digital%20invoice%20on%20tablet%20screen%2C%20professional%20payment%20gateway%20interface%20with%20security%20icons&width=800&height=600&seq=payment-006&orientation=landscape',
        benefits: [
            'Automated recurring billing',
            'Multiple payment methods',
            'Invoice generation',
            'Payment reminders'
        ]
    },
    {
        id: 7,
        category: 'Technology',
        icon: 'ri-smartphone-line',
        title: 'Mobile App',
        description: 'Native mobile apps for iOS and Android with booking, tracking, and communication features.',
        image: 'https://readdy.ai/api/search-image?query=hands%20holding%20smartphone%20displaying%20modern%20fitness%20app%20interface%20with%20workout%20tracking%20class%20booking%20and%20progress%20charts%2C%20gym%20member%20using%20mobile%20app%20on%20treadmill%2C%20sleek%20app%20design%20with%20red%20accents&width=800&height=600&seq=mobile-app-007&orientation=landscape',
        benefits: [
            'Class booking on-the-go',
            'Workout tracking',
            'Push notifications',
            'In-app messaging'
        ]
    },
    {
        id: 8,
        category: 'Operations',
        icon: 'ri-dumbbell-line',
        title: 'Equipment Management',
        description: 'Track equipment maintenance, usage, and lifecycle with automated service reminders.',
        image: 'https://readdy.ai/api/search-image?query=gym%20equipment%20with%20digital%20maintenance%20tracking%20tags%20and%20QR%20codes%2C%20technician%20using%20tablet%20to%20scan%20and%20log%20equipment%20service%2C%20rows%20of%20well-maintained%20treadmills%20and%20weight%20machines%20with%20status%20indicators&width=800&height=600&seq=equipment-008&orientation=landscape',
        benefits: [
            'Maintenance scheduling',
            'Usage tracking',
            'Warranty management',
            'Service history logs'
        ]
    },
    {
        id: 9,
        category: 'Management',
        icon: 'ri-file-list-3-line',
        title: 'Membership Plans',
        description: 'Flexible plan creation with custom pricing, benefits, and automated tier management.',
        image: 'https://readdy.ai/api/search-image?query=digital%20display%20showing%20tiered%20membership%20plans%20with%20pricing%20and%20benefits%2C%20premium%20gold%20silver%20bronze%20membership%20cards%2C%20professional%20pricing%20comparison%20interface%20on%20large%20screen%20at%20gym%20reception&width=800&height=600&seq=plans-009&orientation=landscape',
        benefits: [
            'Unlimited plan types',
            'Custom pricing rules',
            'Family plans support',
            'Promotional pricing'
        ]
    },
    {
        id: 10,
        category: 'Technology',
        icon: 'ri-notification-3-line',
        title: 'Smart Notifications',
        description: 'Automated SMS, email, and push notifications for bookings, payments, and announcements.',
        image: 'https://readdy.ai/api/search-image?query=smartphone%20screen%20showing%20multiple%20fitness%20app%20notifications%20for%20class%20reminders%20payment%20confirmations%20and%20gym%20announcements%2C%20notification%20center%20with%20colorful%20alerts%2C%20modern%20push%20notification%20interface%20design&width=800&height=600&seq=notifications-010&orientation=landscape',
        benefits: [
            'Multi-channel delivery',
            'Scheduled campaigns',
            'Personalized messages',
            'Delivery tracking'
        ]
    },
    {
        id: 11,
        category: 'Analytics',
        icon: 'ri-dashboard-line',
        title: 'Real-Time Dashboard',
        description: 'Live monitoring of gym operations with customizable widgets and instant insights.',
        image: 'https://readdy.ai/api/search-image?query=large%20interactive%20dashboard%20on%20wall%20display%20showing%20real-time%20gym%20metrics%2C%20live%20member%20count%20class%20attendance%20revenue%20graphs%2C%20gym%20manager%20monitoring%20operations%20on%20multiple%20screens%2C%20modern%20control%20center%20interface&width=800&height=600&seq=dashboard-011&orientation=landscape',
        benefits: [
            'Live occupancy tracking',
            'Revenue monitoring',
            'Staff activity feed',
            'Custom widgets'
        ]
    },
    {
        id: 12,
        category: 'Operations',
        icon: 'ri-customer-service-2-line',
        title: 'Support System',
        description: 'Integrated ticketing system with live chat, knowledge base, and priority support.',
        image: 'https://readdy.ai/api/search-image?query=customer%20support%20representative%20helping%20gym%20member%20at%20service%20desk%20with%20computer%20showing%20support%20ticket%20system%2C%20live%20chat%20interface%20on%20screen%2C%20professional%20help%20desk%20with%20headset%20and%20multiple%20monitors&width=800&height=600&seq=support-012&orientation=landscape',
        benefits: [
            'Ticket management',
            'Live chat support',
            'Knowledge base',
            'Priority routing'
        ]
    },
    {
        id: 13,
        category: 'Technology',
        icon: 'ri-lock-password-line',
        title: 'Security & Access',
        description: 'Enterprise-grade security with role-based access, audit logs, and data encryption.',
        image: 'https://readdy.ai/api/search-image?query=secure%20gym%20entrance%20with%20biometric%20fingerprint%20scanner%20and%20access%20control%20system%2C%20digital%20security%20interface%20showing%20encrypted%20data%20and%20user%20permissions%2C%20modern%20security%20technology%20with%20lock%20icons%20and%20shields&width=800&height=600&seq=security-013&orientation=landscape',
        benefits: [
            'Data encryption',
            'Role-based access',
            'Audit trail logging',
            'GDPR compliance'
        ]
    },
    {
        id: 14,
        category: 'Finance',
        icon: 'ri-file-chart-line',
        title: 'Financial Reports',
        description: 'Comprehensive financial reporting with P&L statements, tax reports, and expense tracking.',
        image: 'https://readdy.ai/api/search-image?query=professional%20financial%20reports%20and%20charts%20on%20computer%20screens%2C%20profit%20and%20loss%20statements%20with%20colorful%20graphs%2C%20accountant%20reviewing%20gym%20revenue%20data%20on%20tablet%2C%20modern%20financial%20dashboard%20interface&width=800&height=600&seq=finance-014&orientation=landscape',
        benefits: [
            'P&L statements',
            'Tax reporting',
            'Expense tracking',
            'Budget forecasting'
        ]
    },
    {
        id: 15,
        category: 'Technology',
        icon: 'ri-cloud-line',
        title: 'Cloud Infrastructure',
        description: 'Scalable cloud hosting with 99.9% uptime, automatic backups, and global CDN.',
        image: 'https://readdy.ai/api/search-image?query=modern%20data%20center%20with%20glowing%20server%20racks%20and%20cloud%20computing%20visualization%2C%20network%20connections%20and%20data%20flowing%20through%20digital%20infrastructure%2C%20futuristic%20cloud%20technology%20with%20blue%20and%20red%20lights&width=800&height=600&seq=cloud-015&orientation=landscape',
        benefits: [
            '99.9% uptime SLA',
            'Automatic backups',
            'Global CDN',
            'Scalable resources'
        ]
    }
];

export default function FeaturesGrid() {
    const [selectedCategory, setSelectedCategory] = useState('All');
    const filteredFeatures = selectedCategory === 'All'
        ? features
        : features.filter(f => f.category === selectedCategory);

    return (
        <div className="relative">
            <div className="sticky top-0 z-40 bg-gray-950/95 backdrop-blur-lg border-b border-gray-800">
                <div className="max-w-7xl mx-auto px-6 py-6">
                    <div className="flex items-center justify-center gap-3 flex-wrap">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-6 py-2.5 rounded-full font-medium transition-all whitespace-nowrap ${selectedCategory === cat
                                    ? 'bg-gradient-to-r from-red-600 to-red-500 text-white shadow-lg shadow-red-500/30'
                                    : 'bg-gray-800/50 text-gray-300 hover:bg-gray-800 hover:text-white'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {filteredFeatures.map((feature, index) => (
                <section
                    key={feature.id}
                    className="min-h-screen flex items-center relative overflow-hidden"
                    style={{
                        background: index % 2 === 0
                            ? 'linear-gradient(to bottom, #030712, #1a0a0f)'
                            : 'linear-gradient(to bottom, #1a0a0f, #030712)'
                    }}
                >
                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                        <div
                            className="absolute w-96 h-96 bg-red-600/10 rounded-full blur-3xl"
                            style={{
                                top: index % 2 === 0 ? '10%' : '60%',
                                left: index % 3 === 0 ? '10%' : '70%',
                                animation: 'pulse 4s ease-in-out infinite'
                            }}
                        />
                    </div>

                    <div className="max-w-7xl mx-auto px-6 py-20 relative z-10">
                        <div className={`grid lg:grid-cols-2 gap-16 items-center ${index % 2 === 0 ? '' : 'lg:grid-flow-dense'
                            }`}>
                            <div className={index % 2 === 0 ? 'lg:order-1' : 'lg:order-2'}>
                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-600/10 border border-red-600/20 rounded-full mb-6">
                                    <span className="text-red-500 text-sm font-semibold uppercase tracking-wider">
                                        {feature.category}
                                    </span>
                                </div>

                                <h2 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                                    {feature.title}
                                </h2>

                                <p className="text-xl text-gray-300 mb-10 leading-relaxed">
                                    {feature.description}
                                </p>

                                <div className="grid grid-cols-1 gap-4 mb-10">
                                    {feature.benefits.map((benefit, idx) => (
                                        <div key={idx} className="flex items-start gap-3">
                                            <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                <i className="ri-checkbox-circle-fill text-red-500 text-xl"></i>
                                            </div>
                                            <span className="text-gray-300 text-lg">{benefit}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex items-center gap-4">
                                    <button className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-red-500/50 transition-all hover:scale-105 whitespace-nowrap">
                                        Get Started
                                    </button>
                                    <button className="px-8 py-4 bg-gray-800/50 text-white font-semibold rounded-lg hover:bg-gray-800 transition-all whitespace-nowrap">
                                        Learn More
                                    </button>
                                </div>
                            </div>

                            <div className={`relative ${index % 2 === 0 ? 'lg:order-2' : 'lg:order-1'}`}>
                                <div className="relative group">
                                    <div className="absolute -inset-4 bg-gradient-to-r from-red-600/20 to-red-500/20 rounded-2xl blur-2xl group-hover:blur-3xl transition-all opacity-0 group-hover:opacity-100"></div>
                                    <div className="relative overflow-hidden rounded-2xl border border-gray-800 shadow-2xl">
                                        <img
                                            src={feature.image}
                                            alt={feature.title}
                                            className="w-full h-[600px] object-cover transition-transform duration-700 group-hover:scale-110"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-transparent to-transparent"></div>
                                        <div className="absolute top-6 right-6 w-16 h-16 flex items-center justify-center bg-gradient-to-br from-red-600 to-red-500 rounded-2xl shadow-lg">
                                            <i className={`${feature.icon} text-3xl text-white`}></i>
                                        </div>
                                        <div className="absolute bottom-6 left-6 text-8xl font-bold text-white/10">
                                            {String(feature.id).padStart(2, '0')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ))}
        </div>
    );
}
