'use client';

import { motion } from 'framer-motion';

interface StepFinishProps {
  title?: string;
  message?: string;
  success?: boolean;
  onComplete?: () => void;
  children?: React.ReactNode;
}

export default function StepFinish({
  title = "Registration Complete!",
  message = "Your gym has been successfully registered.",
  success = true,
  onComplete,
  children
}: StepFinishProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
      className="text-center py-12"
    >
      {/* Success Icon */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 ${
          success ? 'bg-green-500' : 'bg-red-500'
        }`}
      >
        <i className={`text-white text-4xl ${
          success ? 'ri-check-line' : 'ri-close-line'
        }`}></i>
      </motion.div>
      
      {/* Title */}
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-3xl font-black text-white mb-4"
      >
        {title}
      </motion.h2>
      
      {/* Message */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="text-gray-400 mb-8 max-w-md mx-auto"
      >
        {message}
      </motion.p>

      {/* Custom Content */}
      {children && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          {children}
        </motion.div>
      )}

      {/* Complete Button */}
      {onComplete && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onComplete}
          className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold rounded-xl transition-all duration-300"
        >
          Continue
        </motion.button>
      )}
    </motion.div>
  );
}
