"use client";

import { useEffect, useState } from "react";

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
        setLoadingText(textStages[textIndex]);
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
        <div className="w-24 h-12 relative mx-auto">
          {/* <div className="absolute left-0 top-0 w-6 h-12 bg-gradient-to-b from-red-500 to-red-700 rounded-sm shadow-lg transition-transform transform hover:scale-105" />
          <div className="absolute right-0 top-0 w-6 h-12 bg-gradient-to-b from-red-500 to-red-700 rounded-sm shadow-lg transition-transform transform hover:scale-105" />
          <div className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-3 bg-gradient-to-r from-red-600 to-red-800 rounded-full shadow-md" /> */}

          {/* rotating ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 border-2 border-red-500/30 rounded-full animate-spin-slow" />
          </div>

          {/* pulsing glow */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full animate-pulse" />
          </div>
        </div>

        <div
          className="text-black text-2xl font-bold mb-1 tracking-wider"
          style={{ fontFamily: "Rajdhani, sans-serif" }}
        >
          REPSET
        </div>
        <div className="text-black text-xs tracking-widest">GYM MANAGEMENT</div>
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
