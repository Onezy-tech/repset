import Loader from "@/components/ui/Loader";
import ScrollProgress from "@/components/ui/ScrollProgress";
import FloatingElements from "./FloatingElements";
import Hero from "./Hero";
import Features from "./Features";
import Benefits from "./Benefits";
import Pricing from "./Pricing";
import { TestimonialsGridWithCenteredCarousel } from "./Testimonials";
import CTA from "./CTA";
import Footer from "./Footer";

export default function Home() {
  return (
    <>
      <ScrollProgress />
      <FloatingElements />
      <div className="min-h-screen">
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
