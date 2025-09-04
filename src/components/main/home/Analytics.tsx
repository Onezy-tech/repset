"use client";

import { cn } from "@/lib/utils";
import {
    MotionValue,
    animate,
    motion,
    useInView,
    useMotionValue,
    useScroll,
    useTransform,
} from "framer-motion";
import { BarChart, CalendarCheck, CheckCircle, Users } from "lucide-react";
import Image from "next/image";
import { FC, ReactElement, useEffect, useRef } from "react";

// --- TYPE DEFINITIONS ---

interface Metric {
  value: number;
  label: string;
  icon: React.ElementType;
  prefix?: string;
  suffix?: string;
}

interface PersonaData {
  title: string;
  bullets: string[];
  metrics: Metric[];
  imageUrl: string;
  imageAlt: string;
}

// --- DATA ---

const gymOwnerData: PersonaData = {
  title: "Scale Your Fitness Empire",
  bullets: [
    "Maximize revenue with automated billing and sales tools.",
    "Boost member retention through community engagement features.",
    "Streamline operations from the front desk to the back office.",
  ],
  metrics: [
    { value: 35, label: "Revenue Growth", icon: BarChart, suffix: "%" },
    { value: 500, label: "Members Onboarded", icon: Users, suffix: "+" },
    { value: 25, label: "Efficiency Gain", icon: CalendarCheck, suffix: "%" },
  ],
  imageUrl:
    "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?q=80&w=2400&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  imageAlt: "Modern gym interior with advanced fitness equipment",
};

const professionalData: PersonaData = {
  title: "Elevate Your Training Business",
  bullets: [
    "Seamlessly manage clients with dedicated profiles and communication.",
    "Track progress with intuitive tools and visual reports.",
    "Simplify your schedule with effortless booking and calendar sync.",
  ],
  metrics: [
    { value: 95, label: "Client Satisfaction", icon: Users, suffix: "%" },
    {
      value: 8,
      label: "Hours Saved Weekly",
      icon: CalendarCheck,
      suffix: "hrs",
    },
    { value: 200, label: "Custom Workouts", icon: BarChart, suffix: "k+" },
  ],
  imageUrl:
    "https://images.unsplash.com/photo-1547919347-0639b4b518b8?q=80&w=2400&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  imageAlt: "Fitness professional assisting a client with their workout",
};

// --- SUB-COMPONENTS ---

const AnimatedCounter: FC<{ to: number; prefix?: string; suffix?: string }> = ({
  to,
  prefix = "",
  suffix = "",
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const count = useMotionValue(0);
  const rounded: MotionValue<string> = useTransform(
    count,
    (latest: number) => `${prefix}${Math.round(latest)}${suffix}`
  );

  useEffect(() => {
    if (isInView) {
      const controls = animate(count, to, {
        duration: 2.5,
        ease: [0.33, 1, 0.68, 1], // EaseOutQuint
      });
      return () => controls.stop();
    }
    return undefined;
  }, [isInView, count, to]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
};

interface PersonaPanelProps {
  data: PersonaData;
  className?: string;
  parallaxY: MotionValue<string>;
}

const PersonaPanel: FC<PersonaPanelProps> = ({
  data,
  className,
  parallaxY,
}) => {
  return (
    <motion.div
      className={cn(
        "relative overflow-hidden flex items-end p-8 md:p-12 min-h-[90vh] lg:min-h-screen text-foreground",
        className
      )}
    >
      <motion.div className="absolute inset-0 z-0" style={{ y: parallaxY }}>
        <Image
          src={data.imageUrl}
          alt={data.imageAlt}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-center opacity-30"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent" />
      </motion.div>

      <div className="relative z-10 w-full max-w-2xl">
        <h2 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter">
          {data.title}
        </h2>

        <ul className="mt-6 space-y-4">
          {data.bullets.map((item, index) => (
            <li key={index} className="flex items-start gap-3">
              <CheckCircle
                className="h-6 w-6 text-primary flex-shrink-0 mt-1"
                aria-hidden="true"
              />
              <span className="font-body text-base md:text-lg text-foreground/80">
                {item}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-10">
          {data.metrics.map((metric) => (
            <div key={metric.label}>
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-4xl lg:text-5xl font-bold text-success">
                  <AnimatedCounter
                    to={metric.value}
                    prefix={metric.prefix}
                    suffix={metric.suffix}
                  />
                </span>
              </div>
              <p className="font-subheading text-sm font-bold text-foreground/70 uppercase tracking-wider mt-2 flex items-center gap-2">
                <metric.icon
                  className="h-4 w-4 text-foreground/50"
                  aria-hidden="true"
                />
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

// --- MAIN COMPONENT ---

export default function Analytics(): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const parallaxYLeft = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  const parallaxYRight = useTransform(scrollYProgress, [0, 1], ["10%", "-10%"]);

  return (
    <section ref={containerRef} className="bg-background relative">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <PersonaPanel
          data={gymOwnerData}
          className="bg-background"
          parallaxY={parallaxYLeft}
        />
        <PersonaPanel
          data={professionalData}
          className="bg-secondary border-l border-border"
          parallaxY={parallaxYRight}
        />
      </div>
    </section>
  );
}
