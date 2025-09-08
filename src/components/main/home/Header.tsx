"use client";

import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
const logo = "/images/logo.png";

type NavItem = {
  id: string;
  label: string;
  href: string;
};

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "features", label: "Features", href: "/features" },
  { id: "pricing", label: "Pricing", href: "/pricing" },
  { id: "about", label: "About", href: "/about" },
  { id: "contact", label: "Contact", href: "/contact" },
];

export default function Header() {
  const { isSignedIn } = useUser();
  const pathname = usePathname();
  const router = useRouter();

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // track scroll + hash‐section
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
      const pos = window.scrollY + 100;
      for (const { id, href } of NAV_ITEMS) {
        if (!href.startsWith("#")) continue;
        const el = document.getElementById(id);
        if (el && pos >= el.offsetTop && pos < el.offsetTop + el.offsetHeight) {
          return setActiveSection(id);
        }
      }
      if (window.scrollY < 100) setActiveSection("home");
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleClick = (href: string, id: string) => {
    setActiveSection(id);
    setIsMobileMenuOpen(false);
    if (href.startsWith("#")) {
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(href);
    }
  };

  const isPathActive = (href: string) =>
    href !== "#" && href !== "" && pathname === href;

  // Subcomponent for nav links
  function NavLink({ id, label, href }: NavItem) {
    const isActive = href.startsWith("#")
      ? activeSection === id
      : isPathActive(href);

    // Special styling for "Register You Gym" button
    const isRegisterButton = id === "explore";

    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
          className={`relative font-medium transition-all duration-200 hover:scale-105 ${
            isRegisterButton
              ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 animate-pulse"
              : `px-1 py-0.5 ${
                  isActive ? "text-red-400" : "text-gray-300 hover:text-red-400"
                }`
          }`}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          {!isRegisterButton && (
            <span
              className={`absolute left-0 bottom-0 h-[2px] bg-red-500 transition-all ${
                isActive ? "w-full" : "w-0"
              }`}
            />
          )}
        </Link>
      );
    } else {
      return (
        <button
          onClick={() => handleClick(href, id)}
          className={`relative font-medium transition-all duration-200 hover:scale-105 ${
            isRegisterButton
              ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 animate-pulse"
              : `px-1 py-0.5 ${
                  isActive ? "text-red-400" : "text-gray-300 hover:text-red-400"
                }`
          }`}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          {!isRegisterButton && (
            <span
              className={`absolute left-0 bottom-0 h-[2px] bg-red-500 transition-all ${
                isActive ? "w-full" : "w-0"
              }`}
            />
          )}
        </button>
      );
    }
  }

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[8vh] sm:h-[8vh]">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-3"
            >
              <div className="w-8 sm:w-10 h-8 sm:h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center relative">
                <Image
                  src={logo}
                  alt="Repset"
                  className="object-contain filter brightness-0 invert"
                  width={24}
                  height={24}
                />
              </div>
              <span
                className="text-xl sm:text-2xl font-black text-white"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                REPSET
              </span>
            </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.id} {...item} />
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4">
            {!isSignedIn ? (
              <>
                <SignInButton>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="text-gray-300 hover:text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium whitespace-nowrap cursor-pointer"
                  >
                    Login
                  </motion.button>
                </SignInButton>
                <Link href="/gym/register" >
                  <motion.button
                    whileHover={{
                      scale: 1.05,
                      boxShadow: "0 10px 20px rgba(239, 68, 68, 0.3)",
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2 rounded-lg font-bold transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                  >
                    Free Trial
                  </motion.button>
                </Link>
              </>
            ) : (
              <>
               <Link href="/gym/register" >
                  <motion.button
                    whileHover={{
                      scale: 1.05,
                      boxShadow: "0 10px 20px rgba(239, 68, 68, 0.3)",
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2 rounded-lg font-bold transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                  >
                    Free Trial
                  </motion.button>
                </Link>
                <Link
                  href="/redirect"
                  className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2 rounded-lg font-bold transition-all duration-300 shadow-lg whitespace-nowrap"
                >
                  Dashboard
                </Link>
                <UserButton 
                  appearance={{
                    elements: {
                      userButton: "transform-none",
                      userButtonTrigger: "transform-none",
                      avatarBox: "w-10 h-10 transform-none",
                      userButtonPopover: "z-[9999]",
                      userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-xl max-w-[240px] w-[240px] transform-none",
                      userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-2.5 text-sm w-full text-left rounded flex items-center gap-2",
                      userButtonPopoverActionButtonText: "text-gray-300 hover:text-white text-sm",
                      userButtonPopoverFooter: "bg-gray-800 border-t border-gray-700 px-3 py-2 text-xs",
                    }
                  }}
                />
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden w-10 h-10 flex items-center justify-center text-gray-300 hover:text-white transition-colors duration-200"
          >
            <motion.i
              animate={{ rotate: isMobileMenuOpen ? 90 : 0 }}
              className={
                isMobileMenuOpen
                  ? "ri-close-line text-xl"
                  : "ri-menu-line text-xl"
              }
            />
          </button>
        </div>

        {/* Mobile Menu */}
        <motion.div
          initial={false}
          animate={{
            height: isMobileMenuOpen ? "auto" : 0,
            opacity: isMobileMenuOpen ? 1 : 0,
          }}
          transition={{ duration: 0.3 }}
          className="md:hidden overflow-hidden bg-gray-900/95 backdrop-blur-md border-t border-gray-800/50"
        >
          <div className="py-4 space-y-1">
            {NAV_ITEMS.map(({ id, label, href }) => {
              const isActive = href.startsWith("#")
                ? activeSection === id
                : isPathActive(href);
              const isRegisterButton = id === "explore";
              
              return (
                <motion.button
                  key={id}
                  onClick={() => handleClick(href, id)}
                  whileTap={{ scale: 0.95 }}
                  className={`block w-full text-left px-4 py-3 rounded-lg transition-all duration-200 font-medium ${
                    isRegisterButton
                      ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg animate-pulse"
                      : isActive
                      ? "text-red-400 bg-gray-800/50"
                      : "text-gray-300 hover:text-red-400 hover:bg-gray-800/50"
                  }`}
                >
                  {label}
                </motion.button>
              );
            })}

            <div className="pt-4 px-4 space-y-2 border-t border-gray-800/50">
              {!isSignedIn ? (
                <>
                  <SignInButton mode="modal">
                    <button className="w-full text-left text-gray-300 hover:text-white py-2 font-medium cursor-pointer">
                      Login
                    </button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-bold transition-all duration-300 cursor-pointer">
                      Free Trial
                    </button>
                  </SignUpButton>
                </>
              ) : (
                <>
                  <Link
                    href="/redirect"
                    className="block font-medium text-gray-300 hover:text-red-400 py-2"
                  >
                    Dashboard
                  </Link>
                  <div className="py-2">
                    <UserButton 
                      appearance={{
                        elements: {
                          userButton: "transform-none",
                          userButtonTrigger: "transform-none",
                          avatarBox: "w-8 h-8 transform-none",
                          userButtonPopover: "z-[9999]",
                          userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-xl max-w-[280px] transform-none",
                          userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-2 text-sm w-full text-left rounded",
                          userButtonPopoverActionButtonText: "text-gray-300 hover:text-white",
                          userButtonPopoverFooter: "bg-gray-800 border-t border-gray-700 px-2 py-2",
                        }
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.header>
  );
}
