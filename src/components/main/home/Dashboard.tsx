
'use client';

import { useState, useEffect } from 'react';

export default function Dashboard() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.1 }
    );

    const element = document.querySelector('#dashboard-section');
    if (element) observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const tabs = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: 'ri-dashboard-line',
      image: 'https://readdy.ai/api/search-image?query=Modern%20gym%20management%20software%20dashboard%20interface%20with%20dark%20theme%2C%20red%20accent%20colors%2C%20charts%20and%20analytics%2C%20member%20statistics%2C%20class%20schedules%2C%20revenue%20graphs%2C%20clean%20UI%20design%2C%20professional%20business%20software%20interface&width=1200&height=800&seq=dashboard1&orientation=landscape'
    },
    { 
      id: 'members', 
      label: 'Members', 
      icon: 'ri-user-line',
      image: 'https://readdy.ai/api/search-image?query=Gym%20member%20management%20interface%20showing%20member%20profiles%2C%20membership%20plans%2C%20check-in%20system%2C%20member%20photos%2C%20subscription%20status%2C%20dark%20theme%20with%20red%20accents%2C%20modern%20software%20UI%20design&width=1200&height=800&seq=members1&orientation=landscape'
    },
    { 
      id: 'analytics', 
      label: 'Analytics', 
      icon: 'ri-bar-chart-line',
      image: 'https://readdy.ai/api/search-image?query=Gym%20analytics%20dashboard%20with%20revenue%20charts%2C%20membership%20growth%20graphs%2C%20equipment%20usage%20statistics%2C%20peak%20hours%20analysis%2C%20financial%20reports%2C%20dark%20theme%20interface%20with%20red%20accent%20colors&width=1200&height=800&seq=analytics1&orientation=landscape'
    },
    { 
      id: 'settings', 
      label: 'Settings', 
      icon: 'ri-settings-line',
      image: 'https://readdy.ai/api/search-image?query=Gym%20management%20settings%20interface%20showing%20equipment%20configuration%2C%20staff%20permissions%2C%20gym%20hours%20setup%2C%20payment%20settings%2C%20notification%20preferences%2C%20dark%20theme%20with%20red%20accents&width=1200&height=800&seq=settings1&orientation=landscape'
    }
  ];

  const features = [
    {
      icon: 'ri-dashboard-line',
      title: 'Real-time Dashboard',
      description: 'Monitor your gym\'s performance at a glance'
    },
    {
      icon: 'ri-team-line',
      title: 'Staff Management',
      description: 'Manage trainers, schedules, and permissions'
    },
    {
      icon: 'ri-shield-check-line',
      title: 'Secure & Compliant',
      description: 'Enterprise-grade security and data protection'
    },
    {
      icon: 'ri-headphone-line',
      title: '24/7 Support',
      description: 'Expert help whenever you need it'
    }
  ];

  const getCurrentTabImage = () => {
    return tabs.find(tab => tab.id === activeTab)?.image || tabs[0].image;
  };

  return (
    <section id="dashboard-section" className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className={`text-4xl md:text-5xl font-bold text-gray-900 mb-6 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`} style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            Optimize Your 
            <span className="bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent"> Gym Operations</span>
          </h2>
          <p className={`text-xl text-gray-600 max-w-2xl mx-auto transition-all duration-1000 delay-200 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            Powerful dashboard with real-time insights and automated workflows
          </p>
        </div>

        {/* Interactive Dashboard Preview */}
        <div className={`bg-white rounded-2xl shadow-2xl p-8 mb-16 transition-all duration-1000 delay-400 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}>
          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mb-6 p-2 bg-gray-100 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-all duration-300 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-red-600 text-white shadow-lg scale-105'
                    : 'text-gray-600 hover:text-red-600 hover:bg-white'
                }`}
              >
                <i className={`${tab.icon} ${activeTab === tab.id ? 'animate-pulse' : ''}`}></i>
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Dashboard Image with Reduced Hover Effect */}
          <div className="relative group cursor-pointer overflow-hidden rounded-xl">
            <img 
              src={getCurrentTabImage()}
              alt={`Repset ${activeTab} Interface`}
              className="w-full h-auto rounded-xl shadow-lg transition-all duration-700 group-hover:scale-102"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
            <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <i className="ri-expand-diagonal-line text-gray-700"></i>
            </div>
            
            {/* Tab Indicator */}
            <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
              <div className="flex items-center space-x-2">
                <i className={`${tabs.find(tab => tab.id === activeTab)?.icon} text-red-600`}></i>
                <span className="text-sm font-medium text-gray-800 capitalize">{activeTab}</span>
              </div>
            </div>
          </div>

          {/* Tab Description */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <i className={`${tabs.find(tab => tab.id === activeTab)?.icon} text-red-600`}></i>
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1 capitalize" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                  {activeTab} Management
                </h3>
                <p className="text-gray-600 text-sm">
                  {activeTab === 'dashboard' && 'Get a comprehensive overview of your gym\'s performance with real-time metrics and insights.'}
                  {activeTab === 'members' && 'Manage member profiles, subscriptions, check-ins, and track member engagement effortlessly.'}
                  {activeTab === 'analytics' && 'Analyze revenue trends, membership growth, equipment usage, and optimize your business operations.'}
                  {activeTab === 'settings' && 'Configure gym settings, manage staff permissions, equipment setup, and customize your platform.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Feature Cards */}
        <div className="grid md:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`text-center group cursor-pointer transition-all duration-1000 delay-${600 + index * 100} ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-red-600 group-hover:scale-110 transition-all duration-300">
                <i className={`${feature.icon} text-2xl text-red-600 group-hover:text-white transition-colors duration-300`}></i>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-red-600 transition-colors duration-300" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                {feature.title}
              </h3>
              <p className="text-gray-600 group-hover:text-gray-700 transition-colors duration-300">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
