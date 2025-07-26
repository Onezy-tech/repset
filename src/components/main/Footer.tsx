"use client";

import React, { useState, useEffect } from "react";
import { Dumbbell, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useScrollDirection } from "@/hooks/useScrollDirection"; // Adjust path as needed

export function FooterWithGrid() {
  const scrollDir = useScrollDirection();
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    if (scrollDir === "down") setShowBar(true);
    else setShowBar(false);
  }, [scrollDir]);

  return (
    <div className="bg-background font-sans text-foreground">
      {/* ... footer content ... */}
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 pb-24">
        <div className="border-b border-border pb-8">
          <div className="mb-10 max-w-xl">
            <Logo className="justify-start pb-6 pt-0" />
            <p className="mb-6 text-sm text-muted-foreground">
              Powering the future of fitness management.
            </p>
            <div className="flex items-center space-x-4">
              {SOCIALS.map((social) => (
                <Link
                  key={social.name}
                  href={social.href}
                  aria-label={social.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  <social.icon className="h-6 w-6" />
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-10 border-b border-border pb-10 pt-10 md:grid-cols-4">
          <ul className="text-base font-medium text-foreground">
            <li className="mb-4 text-sm font-bold text-foreground">Product</li>
            {PRODUCT_LINKS.map((item, idx) => (
              <li key={"product" + idx} className="mb-4 text-sm font-normal">
                <Link
                  href={item.href}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="text-base font-medium text-foreground">
            <li className="mb-4 text-sm font-bold text-foreground">
              Resources
            </li>
            {RESOURCES_LINKS.map((item, idx) => (
              <li key={"resource" + idx} className="mb-4 text-sm font-normal">
                <Link
                  href={item.href}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="text-base font-medium text-foreground">
            <li className="mb-4 text-sm font-bold text-foreground">Company</li>
            {COMPANY_LINKS.map((item, idx) => (
              <li key={"company" + idx} className="mb-4 text-sm font-normal">
                <Link
                  href={item.href}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
          <div>
            <h3 className="mb-4 text-sm font-bold text-foreground">
              Newsletter
            </h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Get fitness industry insights.
            </p>
            <form className="flex w-full max-w-sm items-center space-x-2">
              <input
                type="email"
                placeholder="Email"
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Sign Up
              </button>
            </form>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 pt-10 md:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Repset. All Rights Reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {LEGAL_LINKS.map((link) => (
              <Link
                key={link.title}
                href={link.href}
                className="text-muted-foreground transition-colors hover:text-primary"
              >
                {link.title}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky bottom bar */}
      <div
        className={cn("fixed bottom-0 left-0 z-50 w-full pointer-events-none")}
        aria-live="polite"
      >
        <div
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-between transition-all duration-400 ease-in-out",
            "border-t border-border bg-background/90 p-4 backdrop-blur-sm pointer-events-auto rounded-t-lg shadow-lg",
            showBar ? "opacity-100 translate-y-0" : "opacity-0 translate-y-full"
          )}
          style={{
            minHeight: "56px",
            transitionProperty: "opacity, transform",
          }}
        >
          <p className="font-sans text-lg font-medium text-foreground">
            Ready to transform your gym?
          </p>
          <a
            href="#"
            className="whitespace-nowrap rounded-md bg-primary px-6 py-2.5 font-sans text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Start Free Trial
          </a>
        </div>
      </div>
    </div>
  );
}

// ---- Static Data ----

const PRODUCT_LINKS = [
  { title: "Features", href: "#" },
  { title: "Pricing", href: "#" },
  { title: "Integrations", href: "#" },
  { title: "API", href: "#" },
];

const RESOURCES_LINKS = [
  { title: "Blog", href: "#" },
  { title: "Help Center", href: "#" },
  { title: "Case Studies", href: "#" },
];

const COMPANY_LINKS = [
  { title: "About Us", href: "#" },
  { title: "Careers", href: "#" },
  { title: "Contact", href: "#" },
];

const LEGAL_LINKS = [
  { title: "Privacy Policy", href: "#" },
  { title: "Terms of Service", href: "#" },
  { title: "Data Security", href: "#" },
  { title: "HIPAA Compliance", href: "#" },
];

const SOCIALS = [
  { name: "Instagram", href: "#", icon: Instagram },
  { name: "Twitter", href: "#", icon: Twitter },
  { name: "LinkedIn", href: "#", icon: Linkedin },
  { name: "YouTube", href: "#", icon: Youtube },
];

const Logo = ({ className }: { className?: string }) => {
  return (
    <Link
      href="/"
      className={cn(
        "flex shrink-0 items-center space-x-2 text-center",
        className
      )}
    >
      <Dumbbell className="h-8 w-8 text-primary" />
      <span className="font-sans text-2xl font-bold text-foreground">
        Repset
      </span>
    </Link>
  );
};
