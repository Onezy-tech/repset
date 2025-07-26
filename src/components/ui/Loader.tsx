
'use client';

import { useEffect, useState } from 'react';

export default function Loader() {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Initializing');

  useEffect(() => {
    // Loading text progression
    const textStages = [
      'Initializing...',
      'Loading components...',
      'Preparing interface...',
      'Almost ready...',
      'Welcome to Repset!'
    ];

    let textIndex = 0;
    const textInterval = setInterval(() => {
      if (textIndex < textStages.length - 1) {
        setLoadingText(textStages[textIndex]);
        textIndex++;
      }
    }, 400);

    // Smooth progress animation
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          clearInterval(textInterval);
          return 100;
        }
        return prev + 1.5;
      });
    }, 30);

    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 2500);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
      clearInterval(textInterval);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-red-950 to-gray-900 flex items-center justify-center z-50 transition-opacity duration-500">
      <div className="relative text-center">
        {/* Main logo container */}
        <div className="relative mb-8">
          {/* Animated dumbbell logo */}
          <div className="w-24 h-12 relative mx-auto">
            <div className="absolute left-0 top-0 w-6 h-12 bg-gradient-to-b from-red-500 to-red-700 rounded-sm shadow-lg transform transition-all duration-300 hover:scale-105"></div>
            <div className="absolute right-0 top-0 w-6 h-12 bg-gradient-to-b from-red-500 to-red-700 rounded-sm shadow-lg transform transition-all duration-300 hover:scale-105"></div>
            <div className="absolute left-6 top-1/2 transform -translate-y-1/2 w-12 h-3 bg-gradient-to-r from-red-600 to-red-800 rounded-full shadow-md"></div>
            
            {/* Rotating ring */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-32 h-32 border-2 border-red-500/30 rounded-full animate-spin-slow"></div>
            </div>
            
            {/* Pulsing glow */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-20 h-20 bg-red-500/20 rounded-full animate-pulse"></div>
            </div>
          </div>
          
          {/* Brand name */}
          <div className="text-white text-3xl font-bold mb-2 tracking-wider" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            REPSET
          </div>
          <div className="text-red-400 text-sm tracking-widest">GYM MANAGEMENT</div>
        </div>
        
        {/* Progress section */}
        <div className="w-80 mx-auto">
          {/* Progress bar */}
          <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mb-4 shadow-inner">
            <div 
              className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-red-600 rounded-full transition-all duration-100 ease-out relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
            </div>
          </div>
          
          {/* Progress percentage */}
          <div className="text-red-400 text-sm font-mono mb-4">
            {Math.round(progress)}%
          </div>
          
          {/* Loading text */}
          <div className="text-gray-300 text-sm min-h-[20px] transition-all duration-300">
            {loadingText}
          </div>
        </div>
        
        {/* Subtle accent elements */}
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2">
          <div className="w-1 h-20 bg-gradient-to-b from-transparent via-red-500 to-transparent opacity-30"></div>
        </div>
        <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
          <div className="w-1 h-20 bg-gradient-to-b from-transparent via-red-500 to-transparent opacity-30"></div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
      `}</style>
    </div>
  );
}
