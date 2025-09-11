
'use client';

import { motion } from 'framer-motion';

const quickActions = [
  {
    id: 1,
    title: "Check In Member",
    description: "Scan QR or search member",
    icon: "ri-qr-scan-line",
    color: "blue",
    action: "scan"
  },
  {
    id: 2,
    title: "Start Class",
    description: "Begin scheduled class",
    icon: "ri-play-circle-line",
    color: "green",
    action: "class"
  },
  {
    id: 3,
    title: "Support Request",
    description: "Get help or report issue",
    icon: "ri-customer-service-2-line",
    color: "purple",
    action: "support"
  },
  {
    id: 4,
    title: "Emergency",
    description: "Alert management",
    icon: "ri-alarm-warning-line",
    color: "red",
    action: "emergency"
  }
];

export default function QuickActions() {
  const handleAction = (action: string) => {
    switch(action) {
      case 'scan':
        // Open QR scanner or member search
        break;
      case 'class':
        // Navigate to class management
        break;
      case 'support':
        // Open support ticket
        break;
      case 'emergency':
        // Trigger emergency alert
        break;
      default:
        break;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2">Quick Actions</h2>
        <p className="text-gray-400 text-sm">Frequently used actions</p>
      </div>

      <div className="space-y-3">
        {quickActions.map((action, index) => (
          <motion.button
            key={action.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleAction(action.action)}
            className={`w-full p-4 rounded-lg border transition-all duration-200 text-left group ${
              action.color === 'blue' ? 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20' :
              action.color === 'green' ? 'bg-green-500/10 border-green-500/30 hover:bg-green-500/20' :
              action.color === 'purple' ? 'bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/20' :
              'bg-red-500/10 border-red-500/30 hover:bg-red-500/20'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 ${
                action.color === 'blue' ? 'bg-blue-500/20 text-blue-400 group-hover:bg-blue-500/30' :
                action.color === 'green' ? 'bg-green-500/20 text-green-400 group-hover:bg-green-500/30' :
                action.color === 'purple' ? 'bg-purple-500/20 text-purple-400 group-hover:bg-purple-500/30' :
                'bg-red-500/20 text-red-400 group-hover:bg-red-500/30'
              }`}>
                <i className={`${action.icon} text-xl`}></i>
              </div>
              
              <div className="flex-1">
                <h3 className="font-semibold text-white group-hover:text-white/90 transition-colors duration-200">
                  {action.title}
                </h3>
                <p className="text-gray-400 text-sm group-hover:text-gray-300 transition-colors duration-200">
                  {action.description}
                </p>
              </div>
              
              <i className="ri-arrow-right-line text-gray-400 group-hover:text-white transition-colors duration-200"></i>
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
