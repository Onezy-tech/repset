"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Footer() {
  const footerSections = [
    {
      title: "Product",
      links: [
        { name: "Features", href: "#features" },
        { name: "Pricing", href: "#pricing" },
      ],
    },
    {
      title: "Company",
      links: [
        { name: "Careers", href: "#" },
        { name: "Contact", href: "#" },
      ],
    },
    {
      title: "Legal",
      links: [
        { name: "Privacy Policy", href: "/privacypolicy" },
        { name: "Terms of Service", href: "/terms" },
        { name: "Refund Policy", href: "/refundpolicy" },
      ],
    },
  ];

  const socialLinks = [
    { name: "Twitter", icon: "ri-twitter-x-line", href: "#" },
    { name: "LinkedIn", icon: "ri-linkedin-line", href: "#" },
    { name: "Facebook", icon: "ri-facebook-line", href: "#" },
    { name: "Instagram", icon: "ri-instagram-line", href: "#" },
    { name: "YouTube", icon: "ri-youtube-line", href: "#" },
  ];

  return (
    <footer className="bg-gradient-to-b from-gray-950 to-black border-t border-gray-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8">
            {/* Company Info - Takes more space on desktop */}
            <div className="sm:col-span-2 lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
              >
                {/* Logo */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20">
                    <i className="ri-fitness-line text-white text-xl"></i>
                  </div>
                  <span className="text-2xl font-black text-white">Repset</span>
                </div>

                {/* Description */}
                <p className="text-gray-400 text-sm leading-relaxed mb-6 max-w-sm">
                  The complete gym management ecosystem connecting fitness
                  businesses, staff, and members in one powerful platform.
                </p>

                {/* Contact Button */}
                <motion.a
                  href="mailto:repset.onezy@gmail.com"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 shadow-lg shadow-red-500/20 hover:shadow-red-500/30 mb-6"
                >
                  <i className="ri-mail-line text-base"></i>
                  Contact Us
                </motion.a>

                {/* Social Links */}
                <div className="flex flex-wrap gap-2.5">
                  {socialLinks.map((social, index) => (
                    <motion.a
                      key={index}
                      href={social.href}
                      whileHover={{ scale: 1.1, y: -2 }}
                      whileTap={{ scale: 0.95 }}
                      className="w-9 h-9 bg-gray-800/50 hover:bg-red-500/20 border border-gray-700/50 hover:border-red-500/30 rounded-lg flex items-center justify-center transition-all duration-300 group"
                      aria-label={social.name}
                    >
                      <i
                        className={`${social.icon} text-base text-gray-400 group-hover:text-red-400 transition-colors duration-300`}
                      ></i>
                    </motion.a>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Footer Links - Better spacing on mobile */}
            <div className="sm:col-span-2 lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-6 lg:gap-8 lg:pl-8">
              {footerSections.map((section, sectionIndex) => (
                <div key={sectionIndex}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: sectionIndex * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <h3 className="text-white font-bold text-sm mb-4">
                      {section.title}
                    </h3>
                    <ul className="space-y-2.5">
                      {section.links.map((link, linkIndex) => (
                        <li key={linkIndex}>
                          <motion.a
                            href={link.href}
                            whileHover={{ x: 3 }}
                            className="text-gray-400 hover:text-red-400 transition-all duration-200 text-sm block"
                          >
                            {link.name}
                          </motion.a>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="py-6 border-t border-gray-800/50"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-gray-400 text-xs sm:text-sm text-center sm:text-left">
              © 2025 Repset. All rights reserved. Built for the future of fitness.
            </p>
            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <Link href="/privacypolicy" className="text-gray-400 hover:text-red-400 transition-colors">
                Privacy
              </Link>
              <span className="text-gray-600">•</span>
              <Link href="/terms" className="text-gray-400 hover:text-red-400 transition-colors">
                Terms
              </Link>
              <span className="text-gray-600">•</span>
              <Link href="/refundpolicy" className="text-gray-400 hover:text-red-400 transition-colors">
                Refunds
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
