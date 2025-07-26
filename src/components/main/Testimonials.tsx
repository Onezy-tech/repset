"use client";
import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

// --- Main Export ---
export function TestimonialsGridWithCenteredCarousel() {
  return (
    <div className="relative w-full max-w-7xl mx-auto px-4 md:px-8 pt-20 overflow-hidden h-full bg-background">
      <div className="pb-20 text-center">
        <h1 className="pt-4 font-heading text-3xl md:text-5xl font-bold text-foreground">
          Trusted by Fitness Professionals
        </h1>
      </div>
      <div className="relative">
        <TestimonialsSlider />
        <div className="h-full max-h-screen md:max-h-none overflow-hidden w-full bg-background opacity-30 [mask-image:radial-gradient(circle_at_center,transparent_10%,white_99%)]">
          <TestimonialsGrid />
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-40 w-full bg-gradient-to-t from-background to-transparent"></div>
    </div>
  );
}

// --- Testimonials Grid ---
export const TestimonialsGrid = () => {
  const first = testimonials.slice(0, 3);
  const second = testimonials.slice(3, 6);
  const third = testimonials.slice(6, 9);
  const fourth = testimonials.slice(9, 12);
  const grid = [first, second, third, fourth];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto ">
      {grid.map((testimonialsCol, index) => (
        <div key={`testimonials-col-${index}`} className="grid gap-4">
          {testimonialsCol.map((testimonial) => (
            <Card key={`testimonial-${testimonial.src}-${index}`}>
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "w-4 h-4",
                      testimonial.rating > i
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-muted-foreground/50"
                    )}
                  />
                ))}
              </div>
              <Quote>{testimonial.quote}</Quote>
              <div className="flex gap-2 items-center mt-8">
                <Image
                  src={testimonial.src}
                  alt={testimonial.name}
                  width={40}
                  height={40}
                  className="rounded-full"
                />
                <div className="flex flex-col">
                  <QuoteDescription>{testimonial.name}</QuoteDescription>
                  <QuoteDescription className="text-xs font-normal text-muted-foreground">
                    {testimonial.designation}
                  </QuoteDescription>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ))}
    </div>
  );
};

// --- Card, Quote, QuoteDescription ---
export const Card = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <div
    className={cn(
      "p-8 rounded-xl border border-border bg-card group transition-all duration-300 hover:border-primary/80 hover:shadow-lg hover:shadow-primary/10",
      className
    )}
  >
    {children}
  </div>
);
export const Quote = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <h3
    className={cn("text-sm font-semibold text-foreground/90 py-2", className)}
  >
    {children}
  </h3>
);
export const QuoteDescription = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <p className={cn("text-sm font-semibold text-foreground", className)}>
    {children}
  </p>
);

// --- Testimonials Data ---
interface Testimonial {
  src: string;
  quote: string;
  name: string;
  designation?: string;
  rating: number;
}
export const testimonials: Testimonial[] = [
  {
    name: "Elena Rossi",
    quote:
      "Repset is now the core of my fitness business. Automated renewals, instant analytics—the platform saves us hours of admin each week!",
    src: "https://randomuser.me/api/portraits/women/65.jpg",
    designation: "Owner, Flex City Gym, Milan",
    rating: 5,
  },
  {
    name: "Sean O'Connor",
    quote:
      "Love the retention tools! Messaging and progress tracking keep my members coming back. Client engagement is up 38%.",
    src: "https://randomuser.me/api/portraits/men/14.jpg",
    designation: "Personal Trainer, Dublin",
    rating: 5,
  },
  {
    name: "Priya Kumar",
    quote:
      "Managing over 650 members is easy now. No check-in lines, smooth payments, and our revenue grew faster than ever this year.",
    src: "https://randomuser.me/api/portraits/women/82.jpg",
    designation: "Manager, FitHub Mumbai",
    rating: 5,
  },
  {
    name: "Gabriel Silva",
    quote:
      "The data insights are incredible. I can see which classes perform and tailor our schedule to boost occupancy.",
    src: "https://randomuser.me/api/portraits/men/51.jpg",
    designation: "Operations, Peak Performance Brazil",
    rating: 4,
  },
  {
    name: "Melissa Carter",
    quote:
      "Our team spends less time on admin and more on coaching! The Repset app gives our trainers true freedom.",
    src: "https://randomuser.me/api/portraits/women/37.jpg",
    designation: "Head Coach, PulseFit Los Angeles",
    rating: 5,
  },
  {
    name: "Hiro Tanaka",
    quote:
      "Engagement challenges and mobile check-ins drove a 27% spike in class attendance. Five stars.",
    src: "https://randomuser.me/api/portraits/men/70.jpg",
    designation: "Club Owner, Tokyo Iron Gym",
    rating: 5,
  },
  {
    name: "Charlotte Dubois",
    quote:
      "Repset powers our member app—from bookings to diet plans. Our members love the modern feel.",
    src: "https://randomuser.me/api/portraits/women/24.jpg",
    designation: "General Manager, ParisFit",
    rating: 5,
  },
  {
    name: "Jorge Martinez",
    quote:
      "Billing, attendance, communication—all in one dashboard. It lets me grow my business at scale.",
    src: "https://randomuser.me/api/portraits/men/29.jpg",
    designation: "Owner, Urban Pump Mexico City",
    rating: 5,
  },
  {
    name: "Lisa Müller",
    quote:
      "Our image is finally as polished as our facility. Better reporting for owners, easier logins for members.",
    src: "https://randomuser.me/api/portraits/women/52.jpg",
    designation: "Manager, Stronghaus Berlin",
    rating: 4,
  },
  {
    name: "Matteo Bianchi",
    quote:
      "Repset means no more paperwork. My team onboards, charges, and schedules digitally. Smooth experience!",
    src: "https://randomuser.me/api/portraits/men/31.jpg",
    designation: "Owner, Bianchi Wellness Rome",
    rating: 5,
  },
  {
    name: "Sophie Evans",
    quote:
      "24/7 support and real-time alerts are game changers. Our front-desk staff can focus on the member experience.",
    src: "https://randomuser.me/api/portraits/women/88.jpg",
    designation: "Co-Founder, Iron Valley UK",
    rating: 5,
  },
  {
    name: "David Kim",
    quote:
      "With one tap, new clients sign up and get training plans. Memberships up 21% year over year! Highly recommend.",
    src: "https://randomuser.me/api/portraits/men/9.jpg",
    designation: "Trainer, Seoul Fitness Pro",
    rating: 5,
  },
];

// --- Carousel/Slider using Framer Motion ---
export const TestimonialsSlider = () => {
  const [active, setActive] = useState<number>(0);
  const [autorotate, setAutorotate] = useState<boolean>(true);
  const testimonialsRef = useRef<HTMLDivElement>(null);

  const slicedTestimonials = testimonials.slice(0, 3);

  // Auto-rotate
  useEffect(() => {
    if (!autorotate) return;
    const interval = setInterval(() => {
      setActive((prev) => (prev + 1) % slicedTestimonials.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [autorotate, slicedTestimonials.length]);

  // Height fix for carousel
  const heightFix = () => {
    if (testimonialsRef.current && testimonialsRef.current.parentElement)
      testimonialsRef.current.parentElement.style.height = `${testimonialsRef.current.clientHeight}px`;
  };

  useEffect(() => {
    heightFix();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") heightFix();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  return (
    <section className="absolute inset-0 mt-20 md:mt-60">
      <div className="max-w-3xl mx-auto  relative z-40 h-80">
        <div className="relative pb-12 md:pb-20">
          {/* Carousel */}
          <div className="text-center">
            {/* Testimonial image */}
            <div className="relative h-40 [mask-image:_linear-gradient(0deg,transparent,#FFFFFF_30%,#FFFFFF)] md:[mask-image:_linear-gradient(0deg,transparent,#FFFFFF_40%,#FFFFFF)]">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[480px] h-[480px] -z-10 pointer-events-none before:rounded-full rounded-full before:absolute before:inset-0 before:bg-gradient-to-b before:from-primary/20 before:to-transparent before:to-20% after:rounded-full after:absolute after:inset-0 after:bg-card after:m-px before:-z-20 after:-z-20">
                <AnimatePresence mode="wait">
                  {slicedTestimonials.map((item, index) =>
                    active === index ? (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        transition={{ duration: 0.5 }}
                        className="absolute inset-0 h-full -z-10 flex items-center justify-center"
                      >
                        <Image
                          className="relative top-11 left-1/2 -translate-x-1/2 rounded-full"
                          src={item.src}
                          width={56}
                          height={56}
                          alt={item.name}
                        />
                      </motion.div>
                    ) : null
                  )}
                </AnimatePresence>
              </div>
            </div>
            {/* Text */}
            <div className="mb-10 transition-all duration-150 delay-300 ease-in-out px-8 sm:px-6">
              <div className="relative flex flex-col" ref={testimonialsRef}>
                <AnimatePresence mode="wait">
                  {slicedTestimonials.map((item, index) =>
                    active === index ? (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.5 }}
                        className="absolute left-0 right-0"
                        style={{ position: "absolute" }}
                      >
                        <div className="text-lg text-foreground md:text-xl font-bold">
                          {item.quote}
                        </div>
                      </motion.div>
                    ) : null
                  )}
                </AnimatePresence>
              </div>
            </div>
            {/* Buttons */}
            <div className="flex flex-wrap justify-center -m-1.5 px-8 sm:px-6">
              {slicedTestimonials.map((item, index) => (
                <button
                  className={cn(
                    "px-4 py-1.5 rounded-full m-1.5 text-xs font-semibold border transition-all duration-300",
                    active === index
                      ? "border-primary text-primary shadow-[0_0_12px_theme(colors.primary)]"
                      : "border-border bg-secondary text-muted-foreground hover:bg-muted/50"
                  )}
                  key={index}
                  onClick={() => {
                    setActive(index);
                    setAutorotate(false);
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
