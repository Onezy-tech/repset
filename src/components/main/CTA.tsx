
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CTA() {
  const [isVisible, setIsVisible] = useState(false);
  const [counters, setCounters] = useState({ gyms: 0, members: 0, uptime: 0 });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            
            // Animate counters
            const targets = { gyms: 5000, members: 500, uptime: 99.9 };
            const duration = 2000;
            const steps = 60;
            const stepDuration = duration / steps;
            
            let currentStep = 0;
            const interval = setInterval(() => {
              if (currentStep <= steps) {
                setCounters({
                  gyms: Math.floor((targets.gyms * currentStep) / steps),
                  members: Math.floor((targets.members * currentStep) / steps),
                  uptime: parseFloat(((targets.uptime * currentStep) / steps).toFixed(1))
                });
                currentStep++;
              } else {
                clearInterval(interval);
              }
            }, stepDuration);
          }
        });
      },
      { threshold: 0.1 }
    );

    const element = document.querySelector('#cta-section');
    if (element) observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <section 
      id="cta-section"
      className="py-20 relative overflow-hidden"
      style={{
        backgroundImage: 'url(https://readdy.ai/api/search-image?query=Professional%20fitness%20center%20with%20modern%20equipment%2C%20clean%20environment%2C%20motivational%20atmosphere%2C%20red%20and%20orange%20accent%20lighting%2C%20dynamic%20workout%20space%2C%20business%20success%20concept&width=1920&height=600&seq=cta1&orientation=landscape)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-red-900/80 to-orange-900/90"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center">
          <h2 className={`text-4xl md:text-5xl font-bold text-white mb-6 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`} style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            Ready to Transform
            <br />
            Your Fitness Business?
          </h2>
          <p className={`text-xl text-white/90 max-w-2xl mx-auto mb-8 transition-all duration-1000 delay-200 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            Join thousands of gym owners who have already revolutionized their operations with Repset.
          </p>
          
          <div className={`flex flex-col sm:flex-row gap-4 justify-center mb-12 transition-all duration-1000 delay-400 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <Link 
              href="#signup" 
              className="bg-white text-red-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer whitespace-nowrap group"
            >
              <span className="flex items-center gap-2">
                Start Free Trial
                <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform duration-300"></i>
              </span>
            </Link>
            <Link 
              href="#contact" 
              className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-red-600 transition-all duration-300 hover:scale-105 cursor-pointer whitespace-nowrap group"
            >
              <span className="flex items-center gap-2">
                <i className="ri-calendar-line group-hover:scale-110 transition-transform duration-300"></i>
                Schedule Demo
              </span>
            </Link>
          </div>
          
          {/* Statistics */}
          <div className="grid md:grid-cols-3 gap-8">
            <div className={`text-center group transition-all duration-1000 delay-600 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}>
              <div className="text-3xl font-bold text-white mb-2 group-hover:scale-110 transition-transform duration-300">
                {counters.gyms.toLocaleString()}+
              </div>
              <div className="text-white/80 group-hover:text-white transition-colors duration-300">Active Gyms</div>
              <div className="w-12 h-1 bg-gradient-to-r from-red-500 to-orange-500 mx-auto mt-2 group-hover:w-16 transition-all duration-300"></div>
            </div>
            <div className={`text-center group transition-all duration-1000 delay-800 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}>
              <div className="text-3xl font-bold text-white mb-2 group-hover:scale-110 transition-transform duration-300">
                {counters.members}K+
              </div>
              <div className="text-white/80 group-hover:text-white transition-colors duration-300">Members Managed</div>
              <div className="w-12 h-1 bg-gradient-to-r from-red-500 to-orange-500 mx-auto mt-2 group-hover:w-16 transition-all duration-300"></div>
            </div>
            <div className={`text-center group transition-all duration-1000 delay-1000 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}>
              <div className="text-3xl font-bold text-white mb-2 group-hover:scale-110 transition-transform duration-300">
                {counters.uptime}%
              </div>
              <div className="text-white/80 group-hover:text-white transition-colors duration-300">Uptime</div>
              <div className="w-12 h-1 bg-gradient-to-r from-red-500 to-orange-500 mx-auto mt-2 group-hover:w-16 transition-all duration-300"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
