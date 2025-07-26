import React from "react";
import Hero from "./Hero";
import GymFeaturesGrid from "./GymFeaturesGrid";
import { GridBackground } from "../ui/GridBg";
import Showcase from "./ShowCase";
import Analytics from "./Analytics";
import { TestimonialsGridWithCenteredCarousel } from "./Testimonials";
import Pricing from "./Pricing";
import { FrequentlyAskedQuestionsAccordion } from "./FAQ";
import { FooterWithGrid } from "./Footer";

type Props = {};

const MainPage = (props: Props) => {
  return (
    <main>
      <GridBackground />
      <Hero />
      <GymFeaturesGrid />
      <Showcase />
      <Analytics />
      <TestimonialsGridWithCenteredCarousel />
      <Pricing />
      <FrequentlyAskedQuestionsAccordion />
      <FooterWithGrid />
    </main>
  );
};

export default MainPage;
