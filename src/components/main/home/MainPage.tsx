import ScrollProgress from "@/components/ui/ScrollProgress";
import Benefits from "./Benefits";
import CTA from "./CTA";
import Features from "./Features";
import FloatingElements from "./FloatingElements";
import Footer from "./Footer";
import Hero from "./Hero";
import Pricing from "./Pricing";

export default function Home() {
  return (
    <>
      <ScrollProgress />
      <FloatingElements />
      <div className="relative min-h-screen">
        <Hero />
        <Features />
        <Benefits />
        <Pricing />
        {/* <TestimonialsGridWithCenteredCarousel /> */}
        <CTA />
        <Footer />

      </div>
    </>
  );
}
