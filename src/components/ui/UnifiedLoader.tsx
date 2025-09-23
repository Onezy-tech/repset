"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const logo = "/images/logo.png";

// Loading text options for different contexts
const loadingTexts = {
  default: [
    "Initializing...",
    "Loading components...",
    "Preparing interface...",
    "Almost ready...",
    "Welcome to Repset!",
  ],
  saving: [
    "Saving...",
    "Processing changes...",
    "Almost done...",
    "Saved successfully!",
  ],
  loading: [
    "Loading...",
    "Fetching data...",
    "Please wait...",
    "Ready!",
  ],
};

interface UnifiedLoaderProps {
  variant?: 'fullscreen' | 'inline' | 'small' | 'overlay';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showProgress?: boolean;
  showText?: boolean;
  textType?: keyof typeof loadingTexts;
  customText?: string;
  className?: string;
  duration?: number;
  onComplete?: () => void;
}

export default function UnifiedLoader({
  variant = 'fullscreen',
  size = 'md',
  showProgress = true,
  showText = true,
  textType = 'default',
  customText,
  className = '',
  duration = 2500,
  onComplete
}: UnifiedLoaderProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState(
    customText || loadingTexts[textType][0] || "Loading..."
  );

  // Size configurations for different variants
  const sizeConfig = {
    xs: { logo: 24, container: "w-6 h-6", text: "text-xs" },
    sm: { logo: 32, container: "w-8 h-8", text: "text-sm" },
    md: { logo: 48, container: "w-12 h-12", text: "text-sm" },
    lg: { logo: 64, container: "w-16 h-16", text: "text-base" },
    xl: { logo: 200, container: "w-[33vw] h-[33vh]", text: "text-sm" }
  };

  const currentSize = sizeConfig[size];

  useEffect(() => {
    // Always start progress from 0 when component mounts
    setProgress(0);
    
    // Text progression (only for dynamic text types)
    let textInterval: NodeJS.Timeout | undefined;
    if (showText && !customText && duration > 0) {
      const textStages = loadingTexts[textType];
      let textIndex = 0;
      textInterval = setInterval(() => {
        if (textIndex < textStages.length - 1) {
          setLoadingText(textStages[textIndex] || "Loading...");
          textIndex++;
        }
      }, duration / textStages.length);
    }

    // Progress animation - always animate if showProgress is true
    let progressInterval: NodeJS.Timeout | undefined;
    if (showProgress) {
      if (duration > 0) {
        // Animate to 100% over the duration
        progressInterval = setInterval(() => {
          setProgress((prev) => {
            const increment = 100 / (duration / 30); // 30ms intervals
            if (prev >= 100) {
              clearInterval(progressInterval);
              return 100;
            }
            return Math.min(prev + increment, 100);
          });
        }, 30);
      } else {
        // For infinite loading (duration=0), animate to ~90% and stay there
        progressInterval = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90; // Stay at 90% to indicate still loading
            }
            return prev + 2;
          });
        }, 50);
      }
    }

    // Only auto-hide if duration > 0
    let timer: NodeJS.Timeout | undefined;
    if (duration > 0) {
      timer = setTimeout(() => {
        setIsVisible(false);
        onComplete?.();
      }, duration);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (progressInterval) clearInterval(progressInterval);
      if (textInterval) clearInterval(textInterval);
    };
  }, [showText, showProgress, customText, textType, duration, onComplete]);

  if (!isVisible) return null;

  // Small variant - static logo with rotating glow
  if (variant === 'small') {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className={`relative ${currentSize.container}`}>
          <Image 
            src={logo} 
            alt="Loading"
            className="object-contain"
            width={currentSize.logo}
            height={currentSize.logo}
            priority
          />
          {/* Rotating glow effect around static logo */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className={`${size === 'xs' ? 'w-6 h-6' : size === 'sm' ? 'w-8 h-8' : 'w-12 h-12'} border-2 border-transparent border-t-red-500 rounded-full`}
            />
          </div>
        </div>
        {showText && customText && (
          <span className={`ml-2 text-gray-400 ${currentSize.text}`}>
            {customText}
          </span>
        )}
      </div>
    );
  }

  // Overlay variant - modal-like overlay
  if (variant === 'overlay') {
    return (
      <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 ${className}`}>
        <div className="bg-gradient-to-br from-gray-800/90 to-gray-900/90 backdrop-blur-lg rounded-xl p-6 border border-gray-700/50 shadow-2xl">
          <div className="text-center">
            <div className="relative mb-4 flex items-center justify-center">
              <div className={`relative ${currentSize.container}`}>
                <Image 
                  src={logo} 
                  alt="Loading"
                  className="object-contain"
                  width={currentSize.logo}
                  height={currentSize.logo}
                  priority
                />
                {/* Rotating glow around static logo */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-16 h-16 border-2 border-transparent border-t-red-500 rounded-full"
                  />
                </div>
              </div>
            </div>
            
            {showText && (
              <div className={`text-gray-300 ${currentSize.text} min-h-[20px] transition-all duration-300`}>
                {loadingText}
              </div>
            )}

            {showProgress && (
              <div className="w-64 mx-auto mt-4">
                <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mb-2 shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-red-600 rounded-full transition-all duration-100 ease-out relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
                  </div>
                </div>
                <div className="text-red-400 text-xs font-mono">
                  {Math.round(progress)}%
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Inline variant - for use within content areas
  if (variant === 'inline') {
    return (
      <div className={`w-full flex flex-col items-center justify-center py-8 ${className}`}>
        <div className="relative mb-6 flex flex-col items-center">
          <div className="relative flex items-center justify-center">
            <div className={`relative ${currentSize.container}`}>
              <Image 
                src={logo} 
                alt="Loading"
                className="object-contain"
                width={currentSize.logo}
                height={currentSize.logo}
                priority
              />
              {/* Rotating glow around static logo */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className={`${size === 'xl' ? 'w-52 h-52' : 'w-16 h-16'} border-4 border-transparent border-t-red-500 border-r-red-400 rounded-full`}
                />
              </div>
              {/* Pulsing glow effect */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div 
                  animate={{ opacity: [0.2, 0.6, 0.2] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className={`${size === 'xl' ? 'w-20 h-20' : 'w-8 h-8'} bg-red-500/20 rounded-full`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {showProgress && (
          <div className="w-full max-w-md">
            <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mb-3 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-red-600 rounded-full transition-all duration-100 ease-out relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute inset-0 bg-white/30 animate-pulse" />
              </div>
            </div>
            <div className="text-gray-600 text-sm font-mono mb-2 text-center">
              {Math.round(progress)}%
            </div>
          </div>
        )}
        
        {showText && (
          <div className={`text-gray-600 ${currentSize.text} min-h-[20px] text-center`}>
            {loadingText}
          </div>
        )}
      </div>
    );
  }

  // Fullscreen variant - the original loader
  return (
    <div className={`fixed inset-0 bg-gradient-to-br from-gray-900 via-red-950 to-gray-900 flex items-center justify-center z-50 transition-opacity duration-500 ${className}`}>
      <div className="relative text-center">
        <div className="relative mb-8">
          {/* Static logo with rotating elements */}
          <div className="w-[33vw] h-[33vh] relative mx-auto flex items-center justify-center">
            <Image 
              src={logo} 
              alt="Logo"
              className="object-contain"
              width={200}
              height={200}
              priority
            />

            {/* Rotating border around logo */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="w-52 h-52 border-4 border-transparent border-t-red-500 border-r-red-400 rounded-full"
              />
            </div>

            {/* Pulsing glow */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div 
                animate={{ opacity: [0.2, 0.6, 0.2], scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-20 h-20 bg-red-500/20 rounded-full"
              />
            </div>
          </div>
        </div>
        
        {/* Progress section */}
        {(showProgress || showText) && (
          <div className="w-80 mx-auto">
            {/* Progress bar */}
            {showProgress && (
              <>
                <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mb-4 shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-red-600 rounded-full transition-all duration-100 ease-out relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
                  </div>
                </div>
                <div className="text-red-400 text-sm font-mono mb-4">
                  {Math.round(progress)}%
                </div>
              </>
            )}

            {/* Loading text */}
            {showText && (
              <div className="text-gray-300 text-sm min-h-[20px] transition-all duration-300">
                {loadingText}
              </div>
            )}
          </div>
        )}

        {/* Subtle accent elements */}
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2">
          <div className="w-1 h-20 bg-gradient-to-b from-transparent via-red-500 to-transparent opacity-30"></div>
        </div>
        <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
          <div className="w-1 h-20 bg-gradient-to-b from-transparent via-red-500 to-transparent opacity-30"></div>
        </div>
      </div>
    </div>
  );
}

// Convenience exports for common use cases
export const FullscreenLoader = (props: Omit<UnifiedLoaderProps, 'variant'>) => (
  <UnifiedLoader {...props} variant="fullscreen" />
);

export const InlineLoader = (props: Omit<UnifiedLoaderProps, 'variant'>) => (
  <UnifiedLoader {...props} variant="inline" />
);

export const SmallLoader = (props: Omit<UnifiedLoaderProps, 'variant'>) => (
  <UnifiedLoader {...props} variant="small" showProgress={false} />
);

export const OverlayLoader = (props: Omit<UnifiedLoaderProps, 'variant'>) => (
  <UnifiedLoader {...props} variant="overlay" />
);