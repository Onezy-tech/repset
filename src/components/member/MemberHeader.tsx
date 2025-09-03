'use client';

import { motion } from 'framer-motion';

interface MemberHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function MemberHeader({ title, subtitle, actions }: MemberHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">{title}</h1>
          {subtitle && (
            <p className="text-gray-400">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="mt-4 sm:mt-0">
            {actions}
          </div>
        )}
      </div>
    </motion.div>
  );
}
