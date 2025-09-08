"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Hero() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, 150]);
  const opacity = useTransform(scrollY, [0, 300], [1, 0]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image + Overlays */}
      <div className="absolute inset-0">
        <img
          src="https://readdy.ai/api/search-image?query=Professional%20modern%20gym%20interior%20with%20sophisticated%20dark%20lighting%20and%20red%20accent%20elements%2C%20high-end%20fitness%20equipment%2C%20contemporary%20industrial%20design%2C%20premium%20fitness%20center%20atmosphere%2C%20dramatic%20lighting%20with%20deep%20shadows%20and%20selective%20red%20highlights%2C%20sleek%20metal%20and%20glass%20surfaces&width=1920&height=1080&seq=hero-bg&orientation=landscape"
          alt="Premium Gym Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950/90 via-gray-950/70 to-gray-950/90" />
        <div className="absolute inset-0 bg-gradient-to-r from-red-900/20 via-transparent to-red-900/20" />
      </div>

      {/* Mouse-reactive glow orbs */}
      <div className="absolute inset-0">
        <motion.div
          className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-500/10 rounded-full blur-3xl"
          animate={{ x: mousePosition.x * 0.02, y: mousePosition.y * 0.02 }}
          transition={{ type: "spring", stiffness: 50, damping: 50 }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-600/5 rounded-full blur-3xl"
          animate={{ x: mousePosition.x * -0.01, y: mousePosition.y * -0.01 }}
          transition={{ type: "spring", stiffness: 30, damping: 30 }}
        />
      </div>

      {/* Content */}
      <motion.div
        style={{ y, opacity }}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full"
      >
        <div className="text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-sm mb-6 sm:mb-8"
          >
            <span className="w-2 h-2 bg-red-500 rounded-full mr-2 sm:mr-3 animate-pulse" />
            <span className="text-red-400 text-xs sm:text-sm font-medium">
              Now serving 500+ fitness centers worldwide
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black text-white mb-4 sm:mb-6 leading-tight"
          >
            The Complete{" "}
            <span className="bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              Gym Ecosystem
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-300 mb-8 sm:mb-12 max-w-4xl mx-auto leading-relaxed px-4"
          >
            Connect gyms, staff, and members in one powerful SaaS platform.
            <br className="hidden sm:block" />
            <span className="text-red-400">
              Manage operations, track progress, drive growth.
            </span>
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center mb-12 sm:mb-16 px-4"
          >
            <Link href="/gym/register">
              <motion.div
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 20px 40px rgba(239, 68, 68, 0.4)",
                }}
                whileTap={{ scale: 0.95 }}
                className="group relative bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-8 sm:px-10 py-3 sm:py-4 rounded-xl text-base sm:text-lg font-bold transition-all duration-300 shadow-xl overflow-hidden w-full sm:w-auto whitespace-nowrap"
              >
                <span className="relative z-10 flex items-center justify-center">
                  Start Free Trial
                  <i className="ri-arrow-right-line ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </motion.div>
            </Link>

            <Link href="#demo">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group flex items-center justify-center text-gray-300 hover:text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl border border-gray-700 hover:border-red-500/50 transition-all duration-300 w-full sm:w-auto whitespace-nowrap"
              >
                <i className="ri-play-circle-line text-xl sm:text-2xl mr-2 sm:mr-3 text-red-400 group-hover:scale-110 transition-transform duration-200" />
                Watch Demo
              </motion.div>
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.9 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 max-w-4xl mx-auto px-4"
          >
            {[
              { number: "500+", label: "Gyms Powered" },
              { number: "1M+", label: "Members Managed" },
              { number: "99.9%", label: "Uptime SLA" },
            ].map((s, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.05 }}
                className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-4 sm:p-6 hover:border-red-500/30 transition-all duration-300"
              >
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-red-500 mb-2">
                  {s.number}
                </div>
                <div className="text-gray-400 font-medium text-sm sm:text-base">
                  {s.label}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-5 sm:w-6 h-8 sm:h-10 border-2 border-gray-600 rounded-full flex justify-center"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1 h-2 sm:h-3 bg-red-500 rounded-full mt-2"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
