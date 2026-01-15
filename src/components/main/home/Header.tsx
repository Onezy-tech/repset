"use client";

import ClientOnlyAuth from "@/components/ui/ClientOnlyAuth";
import ClientOnlyMotion from "@/components/ui/ClientOnlyMotion";
import ClientOnlySignInButton from "@/components/ui/ClientOnlySignInButton";
import { useScrollDirection } from "@/hooks/useScrollDirection";
import { UserButton } from "@clerk/nextjs";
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
  { id: "about", label: "About", href: "/#about" },
  { id: "contact", label: "Contact", href: "/#contact" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const scrollDirection = useScrollDirection();

  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // track hash‐section navigation
  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY;
      const pos = scrollY + 100;
      let foundActiveSection = false;

      for (const { id, href } of NAV_ITEMS) {
        if (!href.startsWith("#")) continue;
        const el = document.getElementById(id);
        if (el && pos >= el.offsetTop && pos < el.offsetTop + el.offsetHeight) {
          setActiveSection(id);
          foundActiveSection = true;
          break;
        }
      }

      // Default to home if no section found and near top
      if (!foundActiveSection && scrollY < 100) {
        setActiveSection("home");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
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

    const handleNavClick = () => {
      setIsMobileMenuOpen(false);
      if (href.startsWith("#")) {
        setActiveSection(id);
        document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
      }
    };

    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
          onClick={() => setIsMobileMenuOpen(false)}
          className={`relative font-medium transition-all duration-200 hover:scale-105 ${isRegisterButton
            ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 animate-pulse"
            : `px-1 py-0.5 ${isActive ? "text-red-400" : "text-gray-300 hover:text-red-400"
            }`
            }`}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          {!isRegisterButton && (
            <span
              className={`absolute left-0 bottom-0 h-[2px] bg-red-500 transition-all ${isActive ? "w-full" : "w-0"
                }`}
            />
          )}
        </Link>
      );
    } else {
      return (
        <button
          onClick={handleNavClick}
          className={`relative font-medium transition-all duration-200 hover:scale-105 ${isRegisterButton
            ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 animate-pulse"
            : `px-1 py-0.5 ${isActive ? "text-red-400" : "text-gray-300 hover:text-red-400"
            }`
            }`}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          {!isRegisterButton && (
            <span
              className={`absolute left-0 bottom-0 h-[2px] bg-red-500 transition-all ${isActive ? "w-full" : "w-0"
                }`}
            />
          )}
        </button>
      );
    }
  }

  return (
    <ClientOnlyMotion
      as="header"
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrollDirection === "top"
        ? "bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50"
        : "bg-transparent"
        }`}
      style={{
        backgroundColor: scrollDirection === "top" ? 'rgba(3, 7, 18, 0.9)' : 'transparent',
        backdropFilter: scrollDirection === "top" ? 'blur(12px)' : 'none',
        borderBottom: scrollDirection === "top" ? '1px solid rgba(31, 41, 55, 0.5)' : 'none',
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: '0.5rem',
      }}
      suppressHydrationWarning
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-16">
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
          <nav className="hidden lg:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.id} {...item} />
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-3">
            <ClientOnlyAuth>
              {({ isSignedIn, isLoaded }: { isSignedIn: boolean; isLoaded: boolean }) => (
                <>
                  {isLoaded && !isSignedIn ? (
                    <>
                      <ClientOnlySignInButton>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="text-gray-300 hover:text-white px-5 py-2.5 rounded-lg transition-colors duration-200 font-medium whitespace-nowrap cursor-pointer hover:bg-gray-800/50"
                        >
                          Login
                        </motion.button>
                      </ClientOnlySignInButton>
                      <Link href="/gym/register" onClick={() => setIsMobileMenuOpen(false)}>
                        <motion.button
                          whileHover={{
                            scale: 1.05,
                            boxShadow: "0 10px 20px rgba(239, 68, 68, 0.3)",
                          }}
                          whileTap={{ scale: 0.95 }}
                          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-lg font-bold transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                        >
                          Free Trial
                        </motion.button>
                      </Link>
                    </>
                  ) : isLoaded && isSignedIn ? (
                    <>
                      <Link href="/redirect" prefetch={true} onClick={() => setIsMobileMenuOpen(false)}>
                        <motion.button
                          whileHover={{
                            scale: 1.05,
                            boxShadow: "0 8px 16px rgba(239, 68, 68, 0.25)",
                          }}
                          whileTap={{ scale: 0.95 }}
                          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-lg font-bold transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer flex items-center gap-2"
                        >
                          <i className="ri-dashboard-line text-lg" />
                          Dashboard
                        </motion.button>
                      </Link>
                      <div className="h-8 w-px bg-gray-700/50 mx-1" />
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        className="relative"
                      >

                        <UserButton
                          appearance={{
                            elements: {
                              avatarBox: "w-9 h-9 ring-2 ring-gray-800 hover:ring-red-500/50 transition-all duration-300",
                              userButtonPopoverCard: "bg-gray-900 border border-gray-800 rounded-xl shadow-xl",
                              userButtonPopoverActionButton: "hover:bg-gray-800 !min-h-[44px]",
                              userButtonPopoverActionButtonText: "text-gray-300",
                              userButtonPopoverActionButtonIcon: "!w-5 !h-5",
                              userButtonPopoverFooter: "hidden"
                            }
                          }}
                        />
                      </motion.div>
                    </>
                  ) : null}
                </>
              )}
            </ClientOnlyAuth>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden w-10 h-10 flex items-center justify-center text-gray-300 hover:text-white transition-colors duration-200"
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
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden overflow-hidden bg-gray-900/95 backdrop-blur-md border-t border-gray-800/50"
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
                    className={`block w-full text-center px-4 py-3 rounded-lg transition-all duration-200 font-medium ${isRegisterButton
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
            </div>
            <div className="p-4 space-y-2 border-t border-gray-800/50">
              <ClientOnlyAuth>
                {({ isSignedIn, isLoaded }: { isSignedIn: boolean; isLoaded: boolean }) => (
                  <>
                    {isLoaded && !isSignedIn ? (
                      <div className="flex flex-col items-center gap-3">
                        <ClientOnlySignInButton>
                          <button
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="w-full bg-gray-800/50 hover:bg-gray-800 text-white py-3 rounded-lg font-bold transition-all duration-300 cursor-pointer border border-gray-700/50"
                          >
                            Login
                          </button>
                        </ClientOnlySignInButton>
                        <Link
                          className="w-full text-center bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-lg font-bold transition-all duration-300 cursor-pointer shadow-lg"
                          href="/gym/register"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Free Trial
                        </Link>
                      </div>
                    ) : isLoaded && isSignedIn ? (
                      <div className="space-y-3">
                        <Link
                          href="/redirect"
                          prefetch={true}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 px-4 rounded-lg font-bold transition-all duration-300 cursor-pointer shadow-lg"
                        >
                          <i className="ri-dashboard-line text-lg" />
                          Dashboard
                        </Link>
                        <button
                          onClick={() => {
                            // Trigger the UserButton click
                            const userButton = document.querySelector('[data-clerk-component="UserButton"] button') as HTMLButtonElement;
                            userButton?.click();
                          }}
                          className="w-full flex items-center justify-start gap-3 p-3 bg-gray-800/30 rounded-lg border border-gray-700/50 hover:bg-gray-800/50 transition-all duration-200 cursor-pointer"
                        >
                          <div className="flex items-center justify-center shrink-0 w-10 h-10" >
                            <UserButton
                              appearance={{
                                elements: {
                                  avatarBox: "w-10 h-10 ring-2 ring-gray-800",
                                  userButtonPopoverCard: "!fixed !inset-x-4 !bottom-4 !top-auto !left-auto !right-auto !transform-none bg-gray-900 border border-gray-800 !max-w-none !w-auto rounded-xl shadow-2xl",
                                  userButtonPopoverActionButton: "hover:bg-gray-800 !min-h-[48px]",
                                  userButtonPopoverActionButtonText: "text-gray-300 !text-base",
                                  userButtonPopoverActionButtonIcon: "!w-5 !h-5",
                                  userButtonPopoverFooter: "hidden",
                                  userPreviewMainIdentifier: "!text-base",
                                  userPreviewSecondaryIdentifier: "!text-sm"
                                }
                              }}
                            />
                          </div>
                          <span className="text-gray-300 text-base font-medium flex-1 text-left leading-10">Your Account</span>
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </ClientOnlyAuth>
            </div>
          </motion.div>
        )}
      </div>
    </ClientOnlyMotion>
  );
}