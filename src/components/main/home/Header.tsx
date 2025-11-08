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
  { id: "home", label: "Home", href: "#home" },
  { id: "features", label: "Features", href: "#features" },
  { id: "pricing", label: "Pricing", href: "#pricing" },
  { id: "about", label: "About", href: "#about" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const scrollDirection = useScrollDirection();

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Update isScrolled based on scroll direction
  useEffect(() => {
    setIsScrolled(scrollDirection !== "top");
  }, [scrollDirection]);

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

    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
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
          onClick={() => handleClick(href, id)}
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
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${isScrolled
        ? "bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50"
        : "bg-transparent"
        }`}
      style={{
        backgroundColor: isScrolled ? 'rgba(3, 7, 18, 0.9)' : 'transparent',
        backdropFilter: isScrolled ? 'blur(12px)' : 'none',
        borderBottom: isScrolled ? '1px solid rgba(31, 41, 55, 0.5)' : 'none',
      }}
      suppressHydrationWarning
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[10vh] sm:h-[10vh]">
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
          <div className="hidden lg:flex items-center gap-4">
            <ClientOnlyAuth>
              {({ isSignedIn, isLoaded }: { isSignedIn: boolean; isLoaded: boolean }) => (
                <>
                  {isLoaded && !isSignedIn ? (
                    <>
                      <ClientOnlySignInButton>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="text-gray-300 hover:text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium whitespace-nowrap cursor-pointer"
                        >
                          Login
                        </motion.button>
                      </ClientOnlySignInButton>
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
                  ) : isLoaded && isSignedIn ? (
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
                            userButton: {
                              width: "2.5rem",
                              height: "2.5rem",
                              borderRadius: "0.5rem",
                              transition: "all 0.2s ease",
                              overflow: "hidden",
                              "&:hover": {
                                transform: "scale(1.05)",
                              }
                            },
                            userButtonTrigger: {
                              width: "2.5rem",
                              height: "2.5rem",
                              borderRadius: "0.5rem",
                              overflow: "hidden",
                            },
                            avatarBox: {
                              width: "2.5rem",
                              height: "2.5rem",
                              borderRadius: "0.5rem",
                              overflow: "hidden",
                            },
                            avatarImage: {
                              borderRadius: "0.5rem",
                              objectFit: "cover",
                            },
                            userButtonPopover: {
                              zIndex: 9999,
                            },
                            userButtonPopoverCard: {
                              background: "#111827",
                              border: "1px solid #374151",
                              borderRadius: "0.5rem",
                              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
                              padding: "0",
                              overflow: "hidden",
                              minWidth: "280px",
                              width: "280px",
                              color: "#ffffff",
                            },
                            userButtonPopoverActions: {
                              background: "#111827",
                              padding: "0",
                            },
                            userButtonPopoverActionButton: {
                              background: "transparent",
                              color: "#d1d5db",
                              border: "none",
                              padding: "12px 16px",
                              fontSize: "14px",
                              fontWeight: "500",
                              borderRadius: "0",
                              display: "flex",
                              alignItems: "center",
                              gap: "12px",
                              transition: "all 0.2s ease",
                              width: "100%",
                              textAlign: "left",
                              margin: "0",
                              "&:hover": {
                                background: "#1f2937",
                                color: "#ffffff",
                              }
                            },
                            userButtonPopoverActionButtonIcon: {
                              color: "#9ca3af",
                              width: "16px",
                              height: "16px",
                            },
                            userButtonPopoverFooter: {
                              background: "#1f2937",
                              borderTop: "1px solid #374151",
                              padding: "12px 16px",
                              fontSize: "12px",
                              color: "#9ca3af",
                              borderRadius: "0",
                              margin: "0",
                            },
                            userPreview: {
                              background: "#1f2937",
                              padding: "16px",
                              borderBottom: "1px solid #374151",
                            },
                            userPreviewMainIdentifier: {
                              color: "#ffffff",
                              fontWeight: "600",
                              fontSize: "16px",
                            },
                            userPreviewSecondaryIdentifier: {
                              color: "#9ca3af",
                              fontSize: "14px",
                            },
                          },
                          variables: {
                            colorPrimary: "#ef4444",
                            colorDanger: "#ef4444",
                            colorSuccess: "#22c55e",
                            colorWarning: "#f59e0b",
                            colorNeutral: "#6b7280",
                            colorText: "#ffffff",
                            colorTextSecondary: "#9ca3af",
                            colorBackground: "#111827",
                            colorInputBackground: "#1f2937",
                            colorInputText: "#ffffff",
                            borderRadius: "0.5rem",
                            spacingUnit: "1rem",
                          }
                        }}
                      />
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
        <motion.div
          initial={false}
          animate={{
            height: isMobileMenuOpen ? "auto" : 0,
            opacity: isMobileMenuOpen ? 1 : 0,
          }}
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

            <div className="pt-4 px-4 space-y-2 border-t border-gray-800/50 ">
              <ClientOnlyAuth>
                {({ isSignedIn, isLoaded }: { isSignedIn: boolean; isLoaded: boolean }) => (
                  <>
                    {isLoaded && !isSignedIn ? (
                      <div className="flex flex-col items-center gap-5">
                        <ClientOnlySignInButton>
                          <button className="w-1/2 bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-bold transition-all duration-300 cursor-pointer">
                            Login
                          </button>
                        </ClientOnlySignInButton>
                        <Link className="w-1/2 text-center bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-bold transition-all duration-300 cursor-pointer" href="/gym/register">
                          Free Trial
                        </Link>
                      </div>
                    ) : isLoaded && isSignedIn ? (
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
                                userButton: {
                                  width: "100%",
                                  justifyContent: "flex-start",
                                  padding: "0",
                                  borderRadius: "0.5rem",
                                  transition: "all 0.2s ease",
                                },
                                userButtonTrigger: {
                                  width: "100%",
                                  justifyContent: "flex-start",
                                  padding: "0",
                                  borderRadius: "0.5rem",
                                  overflow: "hidden",
                                },
                                avatarBox: {
                                  width: "2rem",
                                  height: "2rem",
                                  borderRadius: "0.5rem",
                                  overflow: "hidden",
                                },
                                avatarImage: {
                                  borderRadius: "0.5rem",
                                  objectFit: "cover",
                                },
                                userButtonPopover: {
                                  zIndex: 9999,
                                },
                                userButtonPopoverCard: {
                                  background: "#111827",
                                  border: "1px solid #374151",
                                  borderRadius: "0.5rem",
                                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
                                  padding: "0",
                                  overflow: "hidden",
                                  minWidth: "280px",
                                  width: "280px",
                                  color: "#ffffff",
                                },
                                userButtonPopoverActions: {
                                  background: "#111827",
                                  padding: "0",
                                },
                                userButtonPopoverActionButton: {
                                  background: "transparent",
                                  color: "#d1d5db",
                                  border: "none",
                                  padding: "12px 16px",
                                  fontSize: "14px",
                                  fontWeight: "500",
                                  borderRadius: "0",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "12px",
                                  transition: "all 0.2s ease",
                                  width: "100%",
                                  textAlign: "left",
                                  margin: "0",
                                  "&:hover": {
                                    background: "#1f2937",
                                    color: "#ffffff",
                                  }
                                },
                                userButtonPopoverActionButtonIcon: {
                                  color: "#9ca3af",
                                  width: "16px",
                                  height: "16px",
                                },
                                userButtonPopoverFooter: {
                                  background: "#1f2937",
                                  borderTop: "1px solid #374151",
                                  padding: "12px 16px",
                                  fontSize: "12px",
                                  color: "#9ca3af",
                                  borderRadius: "0",
                                  margin: "0",
                                },
                                userPreview: {
                                  background: "#1f2937",
                                  padding: "16px",
                                  borderBottom: "1px solid #374151",
                                },
                                userPreviewMainIdentifier: {
                                  color: "#ffffff",
                                  fontWeight: "600",
                                  fontSize: "16px",
                                },
                                userPreviewSecondaryIdentifier: {
                                  color: "#9ca3af",
                                  fontSize: "14px",
                                },
                              },
                              variables: {
                                colorPrimary: "#ef4444",
                                colorDanger: "#ef4444",
                                colorSuccess: "#22c55e",
                                colorWarning: "#f59e0b",
                                colorNeutral: "#6b7280",
                                colorText: "#ffffff",
                                colorTextSecondary: "#9ca3af",
                                colorBackground: "#111827",
                                colorInputBackground: "#1f2937",
                                colorInputText: "#ffffff",
                                borderRadius: "0.5rem",
                                spacingUnit: "1rem",
                              }
                            }}
                          />
                        </div>
                      </>
                    ) : null}
                  </>
                )}
              </ClientOnlyAuth>
            </div>
          </div>
        </motion.div>
      </div>
    </ClientOnlyMotion>
  );
}