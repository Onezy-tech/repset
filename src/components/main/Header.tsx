"use client";

import { useUser, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function Header() {
  const { isSignedIn, user } = useUser();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      const sections = ["home", "features", "pricing", "about", "contact"];
      const scrollPosition = window.scrollY + 100;

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (
            scrollPosition >= offsetTop &&
            scrollPosition < offsetTop + offsetHeight
          ) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navItems = [
    { id: "home", label: "Home", href: "#home" },
    { id: "features", label: "Features", href: "#features" },
    { id: "pricing", label: "Pricing", href: "#pricing" },
    { id: "about", label: "About", href: "#about" },
    { id: "contact", label: "Contact", href: "#contact" },
  ];

  const handleNavClick = (href: string, id: string) => {
    setActiveSection(id);
    setIsMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) element.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled ? "bg-white/95 backdrop-blur-md shadow-lg" : "bg-transparent"
      }`}
    >
      <nav className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-8 h-8 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12">
              <img
                src="https://static.readdy.ai/image/d5d10e0debb43561ae8eb44af955995a/986cac66d2a6e74ac2d34b106dcb34c3.webp"
                alt="Repset Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span
              className={`text-2xl font-bold transition-all duration-300 ${
                isScrolled ? "text-gray-900" : "text-white"
              } group-hover:text-red-600`}
              style={{ fontFamily: "Rajdhani, sans-serif" }}
            >
              REPSET
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.href, item.id)}
                className={`relative font-medium transition-all duration-300 cursor-pointer hover:scale-105 ${
                  activeSection === item.id
                    ? "text-red-600 scale-105"
                    : `${
                        isScrolled ? "text-gray-700" : "text-white"
                      } hover:text-red-600`
                }`}
              >
                {item.label}
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-red-600 transition-all duration-300 ${
                    activeSection === item.id ? "w-full" : "w-0"
                  }`}
                ></span>
              </button>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {!isSignedIn ? (
              <>
                <SignInButton mode="modal">
                  <span
                    className={`font-medium cursor-pointer hover:scale-105 transition-all duration-300 ${
                      isScrolled
                        ? "text-gray-700 hover:text-red-600"
                        : "text-white hover:text-red-300"
                    }`}
                  >
                    Login
                  </span>
                </SignInButton>
                <SignUpButton mode="modal">
                  <span className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-all duration-300 cursor-pointer whitespace-nowrap hover:scale-105 hover:shadow-lg hover:shadow-red-500/25">
                    Start Free Trial
                  </span>
                </SignUpButton>
              </>
            ) : (
              <>
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-gray-700 hover:text-red-600 transition-all duration-300"
                >
                  Dashboard
                </Link>
                <UserButton afterSignOutUrl="/" />
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`md:hidden relative w-8 h-8 focus:outline-none transition-all duration-300 ${
              isMobileMenuOpen ? "rotate-180" : ""
            }`}
          >
            <div
              className={`absolute top-2 left-0 w-full h-0.5 transition-all duration-300 ${
                isScrolled ? "bg-gray-900" : "bg-white"
              } ${isMobileMenuOpen ? "rotate-45 top-3" : ""}`}
            ></div>
            <div
              className={`absolute top-4 left-0 w-full h-0.5 transition-all duration-300 ${
                isScrolled ? "bg-gray-900" : "bg-white"
              } ${isMobileMenuOpen ? "opacity-0" : ""}`}
            ></div>
            <div
              className={`absolute top-6 left-0 w-full h-0.5 transition-all duration-300 ${
                isScrolled ? "bg-gray-900" : "bg-white"
              } ${isMobileMenuOpen ? "-rotate-45 top-3" : ""}`}
            ></div>
          </button>
        </div>

        {/* Mobile Menu */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-500 ${
            isMobileMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="py-4 space-y-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.href, item.id)}
                className={`block w-full text-left py-2 font-medium transition-all duration-300 ${
                  activeSection === item.id
                    ? "text-red-600 scale-105"
                    : `${
                        isScrolled ? "text-gray-700" : "text-white"
                      } hover:text-red-600`
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="pt-4 border-t border-gray-200 space-y-3">
              {!isSignedIn ? (
                <>
                  <SignInButton mode="modal">
                    <span
                      className={`block py-2 font-medium transition-colors duration-300 ${
                        isScrolled
                          ? "text-gray-700 hover:text-red-600"
                          : "text-white hover:text-red-300"
                      }`}
                    >
                      Login
                    </span>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <span className="block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-all duration-300 text-center">
                      Start Free Trial
                    </span>
                  </SignUpButton>
                </>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    className="block text-sm font-medium text-gray-700 hover:text-red-600 transition"
                  >
                    Dashboard
                  </Link>
                  <UserButton afterSignOutUrl="/" />
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
