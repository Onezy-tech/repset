"use client";

import { useEffect, useState } from "react";
import Loader from "../ui/Loader";
import ScrollProgress from "../ui/ScrollProgress";
import CTA from "./CTA";
import Dashboard from "./Dashboard";
import Features from "./Features";
import FloatingElements from "./FloatingElements";
import { FooterWithGrid } from "./Footer";
import Header from "./Header";
import Hero from "./Hero";
import Pricing from "./Pricing";
import { TestimonialsGridWithCenteredCarousel } from "./Testimonials";

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Loader />
      <ScrollProgress />
      <FloatingElements />
      <div className="min-h-screen">
        <Header />
        <Hero />
        <Features />
        <Dashboard />
        <Pricing />
        <TestimonialsGridWithCenteredCarousel />
        <CTA />
        <FooterWithGrid />
      </div>
    </>
  );
}
