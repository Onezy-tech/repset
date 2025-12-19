'use client';

import { motion } from 'framer-motion';

interface StepDetailsProps {
  title: string;
  description: string;
  children: React.ReactNode;
  stepNumber?: number;
  totalSteps?: number;
}

export default function StepDetails({
  title,
  description,
  children,
  stepNumber,
  totalSteps
}: StepDetailsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="text-center">
        {stepNumber && totalSteps && (
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-red-400 font-bold">Step {stepNumber}</span>
            <span className="text-gray-400">of</span>
            <span className="text-gray-400">{totalSteps}</span>
          </div>
        )}
        <h2 className="text-3xl font-black text-white mb-2">{title}</h2>
        <p className="text-gray-400">{description}</p>
      </div>

      {/* Content */}
      <div>{children}</div>
    </motion.div>
  );
}
