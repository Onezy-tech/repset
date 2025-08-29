"use client";

import { motion } from "framer-motion";

interface RegisterGymLayoutProps {
  children: React.ReactNode;
}

export default function RegisterGymLayout({
  children,
}: RegisterGymLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-gray-900 via-black to-red-900/20 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)`,
            backgroundSize: "20px 20px",
          }}
        ></div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 w-full">{children}</main>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="relative z-10 bg-black/20 backdrop-blur-xl border-t border-gray-800/50 mt-20"
      >
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-4">
              Need help with registration? Contact our support team
            </p>
            <div className="flex items-center justify-center gap-6">
              <a
                href="mailto:support@repset.com"
                className="text-gray-400 hover:text-red-400 transition-colors duration-200 flex items-center gap-2"
              >
                <i className="ri-mail-line"></i>
                support@repset.com
              </a>
              <a
                href="tel:+1-555-0123"
                className="text-gray-400 hover:text-red-400 transition-colors duration-200 flex items-center gap-2"
              >
                <i className="ri-phone-line"></i>
                +1 (555) 012-3456
              </a>
            </div>
            <div className="mt-6 pt-6 border-t border-gray-800">
              <p className="text-gray-500 text-xs">
                © 2024 Repset. All rights reserved. | Privacy Policy | Terms of
                Service
              </p>
            </div>
          </div>
        </div>
      </motion.footer>
    </div>
  );
}
