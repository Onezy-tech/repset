"use client";

import { useUser, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
// Using native img for static logo to avoid Next image loader
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import logo from "@/assets/Logo_No_Bg.png";

type NavItem = {
  id: string;
  label: string;
  href: string;
};

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "features", label: "Features", href: "/features" },
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "pricing", label: "Pricing", href: "/pricing" },
  { id: "about", label: "About", href: "/about" },
  { id: "contact", label: "Contact", href: "/contact" },
];

export default function Header() {
  const { isSignedIn } = useUser();
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [mobileOpen, setMobileOpen] = useState(false);

  // track scroll + hash‐section
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50);
      const pos = window.scrollY + 100;
      for (let { id, href } of NAV_ITEMS) {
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
    setMobileOpen(false);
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

    const baseText = scrolled ? "text-gray-700" : "text-white";

    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
          className={`
            relative px-1 py-0.5 font-medium transition hover:scale-105
            ${isActive ? "text-red-600" : baseText}
          `}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          <span
            className={`
              absolute left-0 bottom-0 h-[2px] bg-red-600 transition-all
              ${isActive ? "w-full" : "w-0"}
            `}
          />
        </Link>
      );
    } else {
      return (
        <button
          onClick={() => handleClick(href, id)}
          className={`
            relative px-1 py-0.5 font-medium transition hover:scale-105
            ${isActive ? "text-red-600" : baseText}
          `}
          aria-current={isActive ? "page" : undefined}
        >
          {label}
          <span
            className={`
              absolute left-0 bottom-0 h-[2px] bg-red-600 transition-all
              ${isActive ? "w-full" : "w-0"}
            `}
          />
        </button>
      );
    }
  }

  return (
    <header
      className={`
        fixed inset-x-0 top-0 z-50 h-[8vh] transition
        ${scrolled ? "bg-white/90 backdrop-blur shadow" : "bg-transparent"}
      `}
    >
      <nav className="container mx-auto flex items-center justify-between px-6 py-4">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-3">
          <div className="w-8 h-8 transition-transform group-hover:scale-110 group-hover:rotate-12 relative">
            <img src={logo as unknown as string} alt="Repset" className="absolute inset-0 w-full h-full object-contain" />
          </div>
          <span
            className={`
              text-2xl font-bold transition-colors
              ${
                scrolled ? "text-gray-900" : "text-white"
              } group-hover:text-red-600
            `}
            style={{ fontFamily: "Rajdhani, sans-serif" }}
          >
            REPSET
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex space-x-8">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.id} {...item} />
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center space-x-4">
          {!isSignedIn ? (
            <>
              <SignInButton mode="modal">
                <span
                  className={`font-medium transition-colors hover:text-red-600 cursor-pointer ${
                    scrolled ? "text-gray-700" : "text-white"
                  }`}
                >
                  Login
                </span>
              </SignInButton>
              <SignUpButton mode="modal">
                <span className="bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700 transform hover:scale-105">
                  Free Trial
                </span>
              </SignUpButton>
            </>
          ) : (
            <>
              <Link
                href="/redirect"
                className="bg-red-600 text-white px-4 py-1 rounded-lg hover:bg-red-700 transform hover:scale-105"
              >
                Dashboard
              </Link>
              <UserButton afterSignOutUrl="/" />
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className="md:hidden p-1 text-current"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`
          md:hidden bg-white/90 backdrop-blur transition-all overflow-hidden
          ${mobileOpen ? "max-h-60 opacity-100" : "max-h-0 opacity-0"}
        `}
      >
        <div className="px-6 py-4 space-y-4">
          {NAV_ITEMS.map(({ id, label, href }) => {
            const isActive = href.startsWith("#")
              ? activeSection === id
              : isPathActive(href);
            return (
              <button
                key={id}
                onClick={() => handleClick(href, id)}
                className={`
                  block w-full text-left font-medium transition-colors
                  ${
                    isActive
                      ? "text-red-600"
                      : "text-gray-700 hover:text-red-600"
                  }
                `}
              >
                {label}
              </button>
            );
          })}

          <div className="pt-4 border-t border-gray-200 space-y-3">
            {!isSignedIn ? (
              <>
                <SignInButton mode="modal">
                  <span className="block font-medium text-gray-700 hover:text-red-600 cursor-pointer">
                    Login
                  </span>
                </SignInButton>
                <SignUpButton mode="modal">
                  <span className="block bg-red-600 text-white px-3 py-1 rounded-lg text-center hover:bg-red-700">
                    Free Trial
                  </span>
                </SignUpButton>
              </>
            ) : (
              <>
                <Link
                  href="/redirect"
                  className="block font-medium text-gray-700 hover:text-red-600"
                >
                  Dashboard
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
