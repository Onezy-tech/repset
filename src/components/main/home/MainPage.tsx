"use client";

import ScrollProgress from "@/components/ui/ScrollProgress";
import { initializeSmoothScrolling } from "@/utils/smoothScroll";
import { lazy, useEffect } from "react";
import FloatingElements from "./FloatingElements";
import Hero from "./Hero";

// Lazy load non-critical components
const Features = lazy(() => import("./Features"));
const Benefits = lazy(() => import("./Benefits"));
const PlatformDemo = lazy(() => import("./PlatformDemo"));
const Pricing = lazy(() => import("./Pricing"));
const About = lazy(() => import("./About"));
const Contact = lazy(() => import("./Contact"));
const CTA = lazy(() => import("./CTA"));
const Footer = lazy(() => import("./Footer"));

// Loading fallback component
const SectionLoader = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

export default function Home() {
  useEffect(() => {
    // Initialize smooth scrolling behavior
    initializeSmoothScrolling();

    // Preload critical resources
    const preloadCriticalImages = () => {
      const criticalImages = [
        "https://readdy.ai/api/search-image?query=Professional%20modern%20gym%20interior%20with%20sophisticated%20dark%20lighting%20and%20red%20accent%20elements%2C%20high-end%20fitness%20equipment%2C%20contemporary%20industrial%20design%2C%20premium%20fitness%20center%20atmosphere%2C%20dramatic%20lighting%20with%20deep%20shadows%20and%20selective%20red%20highlights%2C%20sleek%20metal%20and%20glass%20surfaces&width=1920&height=1080&seq=hero-bg&orientation=landscape"
      ];

      criticalImages.forEach((src) => {
        const link = document.createElement("link");
        link.rel = "preload";
        link.as = "image";
        link.href = src;
        document.head.appendChild(link);
      });
    };

    preloadCriticalImages();

    // Cleanup function
    return () => {
      // Remove any event listeners if needed
    };
  }, []);

  return (
    <>
      <ScrollProgress />
      <FloatingElements />
      <div className="relative header-offset min-h-screen-safe">
        <Hero />

        <Features />

        <Benefits />

        <PlatformDemo />

        {/* <Pricing /> */}

        <About />

        <Contact />

        <CTA />

        <Footer />
      </div>
    </>
  );
}
