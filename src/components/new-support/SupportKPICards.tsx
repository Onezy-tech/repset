
'use client';

import { motion } from 'framer-motion';

interface SupportTicket {
  status: 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

interface SupportKPICardsProps {
  tickets: SupportTicket[];
  loading: boolean;
}

export default function SupportKPICards({ tickets, loading }: SupportKPICardsProps) {
  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'OPEN').length,
    pending: tickets.filter(t => t.status === 'PENDING').length,
    resolved: tickets.filter(t => t.status === 'RESOLVED').length,
    high: tickets.filter(t => t.priority === 'HIGH').length,
    urgent: tickets.filter(t => t.priority === 'URGENT').length,
  };

  const cards = [
    {
      title: 'Total Tickets',
      value: stats.total,
      icon: 'ri-ticket-line',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
      trend: '+12%',
      trendUp: true
    },
    {
      title: 'Open',
      value: stats.open,
      icon: 'ri-alert-circle-line',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-400',
      trend: '+5%',
      trendUp: true
    },
    {
      title: 'Pending',
      value: stats.pending,
      icon: 'ri-time-line',
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-500/10',
      textColor: 'text-yellow-400',
      trend: '-2%',
      trendUp: false
    },
    {
      title: 'Resolved',
      value: stats.resolved,
      icon: 'ri-check-circle-line',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
      trend: '+8%',
      trendUp: true
    },
    {
      title: 'High Priority',
      value: stats.high,
      icon: 'ri-error-warning-line',
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-500/10',
      textColor: 'text-orange-400',
      trend: '+3%',
      trendUp: true
    },
    {
      title: 'Urgent',
      value: stats.urgent,
      icon: 'ri-alarm-warning-line',
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-500/10',
      textColor: 'text-red-400',
      trend: '0%',
      trendUp: false,
      badge: stats.urgent > 0 ? 'Needs Attention' : null
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          className={`relative overflow-hidden rounded-xl ${card.bgColor} border border-gray-800/50 p-6 hover:border-gray-700/50 transition-all duration-300 group cursor-pointer hover:shadow-xl hover:shadow-${card.color.split('-')[1]}-500/10`}
        >
          {/* Background Gradient */}
          <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-5 group-hover:opacity-10 transition-opacity`} />
          
          <div className="relative">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <motion.div 
                whileHover={{ rotate: 10 }}
                className={`w-12 h-12 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center shadow-lg`}
              >
                <i className={`${card.icon} text-white text-xl`}></i>
              </motion.div>
              
              {card.badge && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="px-2 py-1 bg-red-500/20 text-red-400 text-xs font-medium rounded-full animate-pulse"
                >
                  {card.badge}
                </motion.span>
              )}
            </div>

            {/* Content */}
            <div>
              <div className="flex items-end gap-2 mb-2">
                {loading ? (
                  <div className="w-16 h-8 bg-gray-800/50 rounded animate-pulse"></div>
                ) : (
                  <motion.span 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-2xl font-bold text-white"
                  >
                    {card.value.toLocaleString()}
                  </motion.span>
                )}
                <motion.span 
                  whileHover={{ scale: 1.1 }}
                  className={`text-xs font-medium ${card.trendUp ? 'text-green-400' : 'text-red-400'} flex items-center gap-1`}
                >
                  <motion.i 
                    animate={{ y: card.trendUp ? [0, -2, 0] : [0, 2, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className={`${card.trendUp ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} text-xs`}
                  ></motion.i>
                  {card.trend}
                </motion.span>
              </div>
              <p className="text-sm text-gray-400 font-medium">{card.title}</p>
            </div>

            {/* Hover Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
