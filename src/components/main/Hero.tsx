
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Hero() {
  const [isVisible, setIsVisible] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setIsVisible(true);
    
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section className="min-h-screen relative overflow-hidden flex items-center">
      {/* Background with parallax */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-transform duration-100"
        style={{
          backgroundImage: 'url(https://readdy.ai/api/search-image?query=Modern%20high-tech%20gym%20interior%20with%20sleek%20equipment%2C%20professional%20lighting%2C%20minimalist%20design%2C%20red%20accent%20colors%2C%20futuristic%20fitness%20technology%2C%20clean%20architectural%20lines%2C%20motivational%20atmosphere&width=1920&height=1080&seq=hero1&orientation=landscape)',
          transform: `translate(${mousePosition.x * 0.01}px, ${mousePosition.y * 0.01}px) scale(1.05)`
        }}
      />
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-gray-900/80 to-gray-900/60"></div>
      
      {/* Content */}
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl">
          <div className={`transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
              Power Your Gym with
              <br />
              <span className="bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent animate-pulse">
                REPSET
              </span>
            </h1>
          </div>
          
          <div className={`transition-all duration-1000 delay-300 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl leading-relaxed">
              The complete gym management platform that transforms how you run your fitness business. 
              Streamline operations, boost member engagement, and grow your revenue.
            </p>
          </div>
          
          <div className={`flex flex-col sm:flex-row gap-4 mb-12 transition-all duration-1000 delay-500 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <Link 
              href="#signup" 
              className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:from-red-700 hover:to-red-800 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl cursor-pointer whitespace-nowrap group"
            >
              <span className="flex items-center gap-2">
                Start Free Trial
                <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform duration-300"></i>
              </span>
            </Link>
            <Link 
              href="#demo" 
              className="border-2 border-red-600 text-red-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-red-600 hover:text-white transition-all duration-300 transform hover:scale-105 cursor-pointer whitespace-nowrap group"
            >
              <span className="flex items-center gap-2">
                <i className="ri-play-circle-line group-hover:scale-110 transition-transform duration-300"></i>
                Watch Demo
              </span>
            </Link>
          </div>
          
          <div className={`flex items-center gap-8 text-gray-400 transition-all duration-1000 delay-700 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <div className="flex items-center gap-2">
              <i className="ri-shield-check-line text-green-500"></i>
              <span>SSL Secured</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="ri-cloud-line text-blue-500"></i>
              <span>Cloud Based</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="ri-smartphone-line text-orange-500"></i>
              <span>Mobile Ready</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white animate-bounce">
        <i className="ri-arrow-down-line text-2xl"></i>
      </div>
    </section>
  );
}
