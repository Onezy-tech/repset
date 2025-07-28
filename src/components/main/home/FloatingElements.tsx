
'use client';

import { useEffect, useState } from 'react';

export default function FloatingElements() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden">
      {/* Subtle cursor glow */}
      <div 
        className="absolute w-96 h-96 bg-gradient-radial from-red-500/5 to-transparent rounded-full pointer-events-none transition-all duration-500 ease-out"
        style={{
          left: mousePosition.x - 192,
          top: mousePosition.y - 192,
        }}
      />

      {/* Geometric background patterns */}
      <div className="absolute inset-0 opacity-5">
        <div 
          className="absolute top-20 left-20 w-32 h-32 border border-red-500/20 rounded-lg transform rotate-45 transition-transform duration-1000"
          style={{
            transform: `rotate(45deg) translateY(${scrollY * 0.1}px)`
          }}
        />
        <div 
          className="absolute top-40 right-40 w-24 h-24 border border-orange-500/20 rounded-full transition-transform duration-1000"
          style={{
            transform: `translateY(${scrollY * -0.08}px)`
          }}
        />
        <div 
          className="absolute bottom-40 left-40 w-28 h-28 border border-red-500/20 rounded-lg transform rotate-12 transition-transform duration-1000"
          style={{
            transform: `rotate(12deg) translateY(${scrollY * 0.12}px)`
          }}
        />
      </div>

      {/* Minimal floating elements */}
      <div className="absolute inset-0">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="absolute opacity-10 transition-all duration-1000"
            style={{
              left: `${20 + i * 20}%`,
              top: `${30 + i * 15}%`,
              transform: `translateY(${scrollY * (0.02 + i * 0.01)}px)`,
            }}
          >
            <div className={`w-2 h-2 ${
              i % 2 === 0 ? 'bg-red-500' : 'bg-orange-500'
            } rounded-full animate-pulse`} 
            style={{
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${2 + i * 0.5}s`
            }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
