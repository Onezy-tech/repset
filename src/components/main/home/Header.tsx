"use client";

import { useUser, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import logo from "@/assets/Logo_No_Bg.png";

export default function Header() {
  const { isSignedIn } = useUser();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 50);
      const sections = ["home", "features", "pricing", "about", "contact"];
      const pos = window.scrollY + 100;
      for (const sec of sections) {
        const el = document.getElementById(sec);
        if (el && pos >= el.offsetTop && pos < el.offsetTop + el.offsetHeight) {
          setActiveSection(sec);
          return;
        }
      }
      if (window.scrollY < 100) setActiveSection("home");
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = [
    { id: "home", label: "Home", href: "/" },
    { id: "features", label: "Features", href: "#features" },
    { id: "explore", label: "Explore", href: "/explore" },
    { id: "pricing", label: "Pricing", href: "#pricing" },
    { id: "about", label: "About", href: "#about" },
    { id: "contact", label: "Contact", href: "#contact" },
  ];

  const handleNavClick = (href: string, id: string) => {
    setActiveSection(id);
    setIsMobileMenuOpen(false);
    if (href.startsWith("#")) {
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(href);
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition ${
        isScrolled ? "bg-white/90 backdrop-blur-md shadow" : "bg-transparent"
      }`}
    >
      <nav className="container mx-auto flex items-center justify-between px-6 py-4">
        {/* logo */}
        <Link href="/" className="flex items-center space-x-3">
          <div className="w-8 h-8 transition-transform group-hover:scale-110 group-hover:rotate-12">
            <Image src={logo} alt="Repset" className="object-contain" />
          </div>
          <span
            className={`text-2xl font-bold transition-colors ${
              isScrolled ? "text-gray-900" : "text-white"
            } group-hover:text-red-600`}
            style={{ fontFamily: "Rajdhani, sans-serif" }}
          >
            REPSET
          </span>
        </Link>

        {/* desktop nav */}
        <div className="hidden md:flex space-x-8">
          {navItems.map(({ id, label, href }) => {
            const isActive = activeSection === id;
            const baseColor = isScrolled ? "text-gray-700" : "text-white";

            return href.startsWith("/") ? (
              <Link key={id} href={href} className="relative">
                <a
                  className={`font-medium transition-transform hover:scale-105 ${
                    isActive ? "text-red-600" : baseColor
                  }`}
                >
                  {label}
                </a>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-red-600 transition-all ${
                    isActive ? "w-full" : "w-0"
                  }`}
                />
              </Link>
            ) : (
              <button
                key={id}
                onClick={() => handleNavClick(href, id)}
                className="relative"
              >
                <span
                  className={`font-medium transition-transform hover:scale-105 ${
                    isActive ? "text-red-600" : baseColor
                  }`}
                >
                  {label}
                </span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-red-600 transition-all ${
                    isActive ? "w-full" : "w-0"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* desktop actions */}
        <div className="hidden md:flex items-center space-x-4">
          {!isSignedIn ? (
            <>
              <SignInButton mode="modal">
                <a
                  className={`font-medium transition-colors hover:text-red-600 ${
                    isScrolled ? "text-gray-700" : "text-white"
                  }`}
                >
                  Login
                </a>
              </SignInButton>
              <SignUpButton mode="modal">
                <a className="bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700 transition transform hover:scale-105">
                  Free Trial
                </a>
              </SignUpButton>
            </>
          ) : (
            <>
              <Link href="/admin/dashboard">
                <a className="bg-red-600 text-white px-4 py-1 rounded-lg hover:bg-red-700 transition transform hover:scale-105">
                  Dashboard
                </a>
              </Link>
              <UserButton afterSignOutUrl="/" />
            </>
          )}
        </div>

        {/* mobile toggle */}
        <button
          onClick={() => setIsMobileMenuOpen((o) => !o)}
          className="md:hidden p-1 text-current"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* mobile menu */}
      <div
        className={`md:hidden bg-white/95 backdrop-blur-md transition-all overflow-hidden ${
          isMobileMenuOpen ? "max-h-60 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-6 py-4 space-y-4">
          {navItems.map(({ id, label, href }) => (
            <button
              key={id}
              onClick={() => handleNavClick(href, id)}
              className={`block w-full text-left font-medium ${
                activeSection === id ? "text-red-600" : "text-gray-700"
              } hover:text-red-600`}
            >
              {label}
            </button>
          ))}

          <div className="pt-4 border-t border-gray-200 space-y-3">
            {!isSignedIn ? (
              <>
                <SignInButton mode="modal">
                  <a className="block font-medium text-gray-700 hover:text-red-600">
                    Login
                  </a>
                </SignInButton>
                <SignUpButton mode="modal">
                  <a className="block bg-red-600 text-white px-5 py-2 rounded-lg text-center hover:bg-red-700">
                    Free Trial
                  </a>
                </SignUpButton>
              </>
            ) : (
              <>
                <Link href="/admin/dashboard">
                  <a className="block font-medium text-gray-700 hover:text-red-600">
                    Dashboard
                  </a>
                </Link>
                <UserButton afterSignOutUrl="/" />
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
