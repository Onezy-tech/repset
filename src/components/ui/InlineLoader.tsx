"use client";

// Using native img to avoid Next image loader during build
import { useEffect, useState } from "react";

import logo from "@/assets/Logo_No_Bg.png"; // Adjust the path as necessary

export default function InlineLoader() {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState("Initializing...");

  useEffect(() => {
    const textStages = [
      "Initializing...",
      "Loading components...",
      "Preparing interface...",
      "Almost ready...",
      "Welcome to Repset!",
    ];
    let textIndex = 0;
    const textInterval = setInterval(() => {
      if (textIndex < textStages.length - 1) {
        setLoadingText(textStages[textIndex] || "Loading...");
        textIndex++;
      }
    }, 400);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          clearInterval(textInterval);
          return 100;
        }
        return prev + 1.5;
      });
    }, 30);

    const hideTimer = setTimeout(() => {
      setIsVisible(false);
    }, 2500);

    return () => {
      clearTimeout(hideTimer);
      clearInterval(progressInterval);
      clearInterval(textInterval);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div className="w-full flex flex-col items-center justify-center py-8">
      {/* Logo + brand */}
      <div className="relative mb-6 flex flex-col items-center">
        <div className="w-[33vw] h-[33vh] relative mx-auto">
          <img 
            src={logo as unknown as string} 
            alt="Logo"
            className="absolute inset-0 w-full h-full object-contain"
            loading="eager"
            decoding="async"
          />

          {/* Pulsing glow */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-md">
        <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mb-3 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-red-600 rounded-full transition-all duration-100 ease-out relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-white/30 animate-pulse" />
          </div>
        </div>
        <div className="text-black text-sm font-mono mb-2">
          {Math.round(progress)}%
        </div>
        <div className="text-black text-sm min-h-[20px]">{loadingText}</div>
      </div>

      <style jsx>{`
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
      `}</style>
    </div>
  );
}
