
'use client';

import { motion } from 'framer-motion';

interface SupportHeaderProps {
  onNewTicket: () => void;
  onRefresh: () => void;
}

export default function SupportHeader({ onNewTicket, onRefresh }: SupportHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="relative">
          {/* Background glow */}
          <div className="absolute -inset-4 bg-gradient-to-r from-red-500/10 via-red-500/5 to-transparent rounded-2xl blur-xl" />
          
          <div className="relative">
            <div className="flex items-center gap-3 mb-2">
              <motion.div
                whileHover={{ rotate: 10, scale: 1.1 }}
                className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg"
              >
                <i className="ri-customer-service-2-line text-white text-xl"></i>
              </motion.div>
              <div>
                <motion.h1 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-3xl font-bold text-white"
                >
                  Support Tickets
                </motion.h1>
                <motion.p 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-gray-400 mt-1"
                >
                  Get help from our support team
                </motion.p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onRefresh}
            className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white rounded-lg border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
          >
            <motion.i 
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.3 }}
              className="ri-refresh-line"
            ></motion.i>
            Refresh
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onNewTicket}
            className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-red-500/25 whitespace-nowrap"
          >
            <motion.i 
              whileHover={{ rotate: 90 }}
              className="ri-add-line"
            ></motion.i>
            New Ticket
          </motion.button>
        </div>
      </div>

      {/* Animated underline */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="h-px bg-gradient-to-r from-red-500/50 via-red-500/20 to-transparent mt-6 origin-left"
      />
    </motion.div>
  );
}
