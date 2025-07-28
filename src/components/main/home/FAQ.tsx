"use client";
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQs = [
  {
    question: "How quickly can I onboard my existing members?",
    answer:
      "Our streamlined import process allows you to onboard your entire member database in just a few hours. Simply export your data as a CSV file, and our system will handle the rest, creating profiles and assigning memberships automatically.",
  },
  {
    question: "Does Repset integrate with existing gym equipment?",
    answer:
      "Yes, Repset offers integrations with a wide range of popular smart gym equipment and access control systems. Our API allows for seamless connection to track member workouts, manage facility access, and more. Contact us for a full list of compatible brands.",
  },
  {
    question: "What payment processors are supported?",
    answer:
      "We support industry-leading payment processors like Stripe, Square, and Braintree, ensuring secure and reliable transactions. This allows you to accept credit cards, debit cards, and automated bank transfers with competitive processing fees.",
  },
  {
    question: "Can I manage multiple gym locations?",
    answer:
      "Absolutely. Our multi-location dashboard is designed for chains and franchises. You can manage memberships, staff, classes, and view consolidated analytics across all your locations from a single, centralized account.",
  },
  {
    question: "Is there a mobile app for trainers?",
    answer:
      "Yes, we provide a dedicated mobile app for trainers. It allows them to manage their schedules, book client sessions, track client progress, and communicate with members directly from their smartphones, enhancing efficiency and member engagement.",
  },
  {
    question: "What kind of analytics and reporting do you provide?",
    answer:
      "Repset features a powerful analytics suite that provides deep insights into member retention, revenue trends, class popularity, and facility usage. Generate custom reports to make data-driven decisions and grow your business.",
  },
];
export function FrequentlyAskedQuestionsAccordion() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section className="relative bg-background pt-20 pb-40 md:pt-32 md:pb-40">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 md:grid-cols-2 md:px-8">
        <h2 className="font-[var(--font-heading)] text-center text-4xl tracking-tight text-foreground md:text-left md:text-6xl">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-border">
          {FAQs.map((faq, index) => (
            <FAQItem
              key={index}
              question={faq.question}
              answer={faq.answer}
              open={open}
              setOpen={setOpen}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQItem = ({
  question,
  answer,
  setOpen,
  open,
}: {
  question: string;
  answer: string;
  open: string | null;
  setOpen: (open: string | null) => void;
}) => {
  const isOpen = open === question;

  return (
    <div
      className="group cursor-pointer py-6"
      onClick={() => {
        if (isOpen) {
          setOpen(null);
        } else {
          setOpen(question);
        }
      }}
    >
      <div className="flex items-start">
        <div className="relative mr-4 mt-1 h-6 w-6 flex-shrink-0">
          <Plus
            className={cn(
              "absolute inset-0 h-6 w-6 transform text-foreground transition-all duration-300 group-hover:text-primary",
              isOpen ? "rotate-90 scale-0" : "rotate-0 scale-100"
            )}
          />
          <Minus
            className={cn(
              "absolute inset-0 h-6 w-6 transform text-primary transition-all duration-300",
              isOpen ? "rotate-0 scale-100" : "-rotate-90 scale-0"
            )}
          />
        </div>
        <div>
          <h3 className="font-sans text-lg font-medium text-foreground transition-colors group-hover:text-primary">
            {question}
          </h3>
          <AnimatePresence mode="wait">
            {isOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1, paddingTop: "0.5rem" }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <p className="font-sans text-muted-foreground">{answer}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
