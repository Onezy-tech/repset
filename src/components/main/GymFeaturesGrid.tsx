"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  QrCode,
  Dumbbell,
  ChartBar,
  CalendarDays,
  Users,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  colorClass: string;
  glowColor: string;
}

const features: Feature[] = [
  {
    title: "Check-in System",
    description:
      "Seamless, secure, and fast member check-ins with QR codes and member IDs for a modern gym experience.",
    icon: QrCode,
    colorClass: "text-success",
    glowColor: "rgba(132, 204, 22, 0.15)",
  },
  {
    title: "Workout & Diet Tracking",
    description:
      "Empower members to log workouts and nutrition, keeping them engaged, motivated, and on track with their goals.",
    icon: Dumbbell,
    colorClass: "text-[var(--chart-1)]", // Orange
    glowColor: "rgba(230, 126, 34, 0.15)",
  },
  {
    title: "Progress Analytics",
    description:
      "Visual dashboards and insightful reports show member progress, driving motivation and boosting retention.",
    icon: ChartBar,
    colorClass: "text-blue-500",
    glowColor: "rgba(59, 130, 246, 0.15)",
  },
  {
    title: "Schedule Management",
    description:
      "Easily manage class schedules, book appointments, and handle personal training sessions all in one place.",
    icon: CalendarDays,
    colorClass: "text-purple-500",
    glowColor: "rgba(139, 92, 246, 0.15)",
  },
  {
    title: "Staff Management",
    description:
      "Organize staff schedules, track performance, and manage roles and permissions effortlessly and securely.",
    icon: Users,
    colorClass: "text-teal-400",
    glowColor: "rgba(45, 212, 191, 0.15)",
  },
  {
    title: "Payment Processing",
    description:
      "Securely handle memberships, subscriptions, and one-time payments with our integrated and reliable system.",
    icon: CreditCard,
    colorClass: "text-primary",
    glowColor: "rgba(180, 50, 44, 0.2)",
  },
];

const FeatureCard: React.FC<Feature> = ({
  title,
  description,
  icon: IconComponent,
  colorClass,
  glowColor,
}) => {
  return (
    <div className="group relative h-full rounded-lg bg-card border border-white/5 p-8 overflow-hidden transition-all duration-300 hover:-translate-y-2 will-change-transform">
      <div
        className="absolute top-0 left-0 right-0 h-full w-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(600px circle at 50% -20%, ${glowColor}, transparent 80%)`,
        }}
      />
      <div className="relative z-10 flex flex-col h-full">
        <div className="mb-6 bg-secondary/70 p-4 rounded-lg self-start">
          <IconComponent
            className={cn(
              "w-8 h-8 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6",
              colorClass
            )}
            strokeWidth={1.5}
          />
        </div>
        <h3 className="font-heading text-2xl font-bold text-foreground mb-3">
          {title}
        </h3>
        <p className="font-body text-foreground/70 flex-grow">{description}</p>
      </div>
    </div>
  );
};

export default function GymFeaturesGrid() {
  const ref = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const currentRef = ref.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring" as const,
        damping: 15,
        stiffness: 100,
      },
    },
  };

  return (
    <section className="bg-background text-foreground py-24 sm:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            Everything Your Gym Needs
          </h2>
          <p className="font-body text-lg md:text-xl text-foreground/70">
            Six powerful modules that work together seamlessly.
          </p>
        </div>

        <motion.div
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? "visible" : "hidden"}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature) => (
            <motion.div key={feature.title} variants={itemVariants}>
              <FeatureCard {...feature} />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
