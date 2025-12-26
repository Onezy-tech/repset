'use client';

import { useState } from 'react';

const benefits = [
  {
    id: 'analytics',
    title: 'Advanced Analytics',
    subtitle: 'Data-Driven Decisions',
    description: 'Transform raw data into actionable insights with our comprehensive analytics suite.',
    features: [
      'Real-time member behavior tracking',
      'Predictive revenue forecasting',
      'Equipment utilization optimization',
      'Custom performance dashboards'
    ],
    metric: '300%',
    metricLabel: 'Revenue Growth',
    gradient: 'from-blue-600 to-purple-600'
  },
  {
    id: 'automation',
    title: 'Smart Automation',
    subtitle: 'Effortless Operations',
    description: 'Streamline your gym operations with intelligent automation that works around the clock.',
    features: [
      'Automated member onboarding',
      'Smart scheduling optimization',
      'Intelligent billing management',
      'Proactive maintenance alerts'
    ],
    metric: '85%',
    metricLabel: 'Time Saved',
    gradient: 'from-emerald-600 to-teal-600'
  },
  {
    id: 'experience',
    title: 'Member Experience',
    subtitle: 'Engagement Redefined',
    description: 'Create unforgettable experiences that keep members coming back for more.',
    features: [
      'Personalized workout journeys',
      'Social fitness challenges',
      'Achievement recognition system',
      'Seamless mobile integration'
    ],
    metric: '92%',
    metricLabel: 'Retention Rate',
    gradient: 'from-rose-600 to-pink-600'
  }
];

export default function Benefits() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <section className="py-24 bg-gray-950 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-red-600/10 to-purple-600/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-blue-600/10 to-emerald-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 relative">
        {/* Header */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 bg-red-600/10 border border-red-600/20 rounded-full px-4 py-2 mb-6">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-red-400 text-sm font-medium">Platform Benefits</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
            Elevate Your
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent"> Fitness Business</span>
          </h2>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
            Experience the future of gym management with our premium platform designed for ambitious fitness entrepreneurs.
          </p>
        </div>

        {/* Benefits Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          {benefits.map((benefit, index) => (
            <div
              key={benefit.id}
              className={`group relative transition-all duration-700 ${hoveredIndex === index ? 'scale-105' : ''}`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Card */}
              <div className={`relative h-full p-8 rounded-2xl border transition-all duration-700 backdrop-blur-xl ${hoveredIndex === index ? 'bg-gray-900/80 border-red-500/50 shadow-2xl shadow-red-500/20' : 'bg-gray-900/40 border-gray-800/50'}`}>
                {/* Gradient Overlay */}
                <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-700 bg-gradient-to-br ${benefit.gradient} ${hoveredIndex === index ? 'opacity-5' : ''}`}></div>

                {/* Content */}
                <div className="relative">
                  {/* Metric */}
                  <div className="flex items-center justify-between mb-6">
                    <div className={`text-4xl font-bold transition-colors duration-500 ${hoveredIndex === index ? 'text-red-400' : 'text-gray-400'}`}>
                      {benefit.metric}
                    </div>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 ${hoveredIndex === index ? 'bg-red-600/20 text-red-400' : 'bg-gray-800/50 text-gray-500'}`}>
                      <i
                        className={`ri-${benefit.id === 'analytics'
                          ? 'line-chart'
                          : benefit.id === 'automation'
                            ? 'robot'
                            : 'heart'
                          }-line text-xl`}
                      ></i>
                    </div>
                  </div>

                  {/* Title */}
                  <div className="mb-4">
                    <h3 className="text-2xl font-bold text-white mb-1">{benefit.title}</h3>
                    <p className={`text-sm font-medium transition-colors duration-500 ${hoveredIndex === index ? 'text-red-400' : 'text-gray-500'}`}>
                      {benefit.subtitle}
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-gray-400 mb-6 leading-relaxed">{benefit.description}</p>

                  {/* Features */}
                  <div className="space-y-3">
                    {benefit.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-500 ${hoveredIndex === index ? 'bg-red-500' : 'bg-gray-600'}`}></div>
                        <span className="text-gray-300 text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  {/* Metric Label */}
                  <div className="mt-6 pt-6 border-t border-gray-800/50">
                    <span className="text-xs text-gray-500 uppercase tracking-wider">
                      {benefit.metricLabel}
                    </span>
                  </div>
                </div>

                {/* Hover Indicator */}
                {hoveredIndex === index && (
                  <div className="absolute -top-1 -left-1 -right-1 -bottom-1 rounded-2xl bg-gradient-to-r from-red-600/20 to-pink-600/20 -z-10 animate-pulse"></div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Stats */}
        <div className="grid md:grid-cols-4 gap-8">
          {[
            { value: '10,000+', label: 'Active Gyms', icon: 'building' },
            { value: '2M+', label: 'Members Managed', icon: 'group' },
            { value: '99.9%', label: 'Uptime Guarantee', icon: 'shield-check' },
            { value: '24/7', label: 'Premium Support', icon: 'customer-service-2' }
          ].map((stat, index) => (
            <div key={index} className="text-center group">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-900/50 border border-gray-800/50 rounded-2xl flex items-center justify-center group-hover:border-red-600/30 transition-colors duration-300">
                <i
                  className={`ri-${stat.icon}-line text-2xl text-gray-400 group-hover:text-red-400 transition-colors duration-300`}
                ></i>
              </div>
              <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
              <div className="text-gray-400 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
