
'use client';

import { useState, useEffect } from 'react';

export default function Features() {
  const [visibleFeatures, setVisibleFeatures] = useState(new Set());

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = entry.target.getAttribute('data-feature-index');
            if (index) {
              setVisibleFeatures(prev => new Set([...prev, parseInt(index)]));
            }
          }
        });
      },
      { threshold: 0.1, rootMargin: '50px' }
    );

    const featureElements = document.querySelectorAll('[data-feature-index]');
    featureElements.forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const features = [
    {
      icon: 'ri-team-line',
      title: 'Member Management',
      description: 'Complete member profiles, check-ins, and engagement tracking in one unified dashboard.',
      color: 'red'
    },
    {
      icon: 'ri-calendar-line',
      title: 'Class Scheduling',
      description: 'Automated class booking, instructor management, and capacity optimization.',
      color: 'orange'
    },
    {
      icon: 'ri-bar-chart-line',
      title: 'Analytics & Reports',
      description: 'Real-time insights into membership trends, revenue, and business performance.',
      color: 'red'
    },
    {
      icon: 'ri-smartphone-line',
      title: 'Mobile App',
      description: 'Native iOS and Android apps for members and staff with offline capabilities.',
      color: 'orange'
    },
    {
      icon: 'ri-secure-payment-line',
      title: 'Payment Processing',
      description: 'Automated billing, membership renewals, and secure payment handling.',
      color: 'red'
    },
    {
      icon: 'ri-settings-line',
      title: 'Equipment Tracking',
      description: 'Maintenance schedules, usage analytics, and inventory management.',
      color: 'orange'
    }
  ];

  return (
    <section id='features' className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            Everything Your Gym Needs
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive features designed to streamline every aspect of your fitness business
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div 
              key={index}
              data-feature-index={index}
              className={`bg-white rounded-xl p-8 shadow-lg border border-gray-100 group hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 ${
                visibleFeatures.has(index) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ 
                transitionDelay: `${index * 100}ms`
              }}
            >
              <div className={`w-16 h-16 rounded-lg bg-gradient-to-r ${
                feature.color === 'red' ? 'from-red-500 to-red-600' : 'from-orange-500 to-orange-600'
              } flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <i className={`${feature.icon} text-2xl text-white`}></i>
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-3 group-hover:text-red-600 transition-colors duration-300" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                {feature.title}
              </h3>
              
              <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                {feature.description}
              </p>
              
              <div className={`mt-6 flex items-center text-${feature.color}-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity duration-300`}>
                <span className="mr-2">Learn more</span>
                <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform duration-300"></i>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
