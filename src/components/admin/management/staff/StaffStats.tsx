
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface Staff {
  id: string;
  status: 'active' | 'pending' | 'suspended' | 'inactive';
  shift: { today: string | null };
  certifications: { status: 'valid' | 'expiring' | 'expired' }[];
}

interface StaffStatsProps {
  staff: Staff[];
}

export default function StaffStats({ staff }: StaffStatsProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const stats = {
    total: staff.length,
    active: staff.filter(s => s.status === 'active').length,
    pending: staff.filter(s => s.status === 'pending').length,
    suspended: staff.filter(s => s.status === 'suspended').length,
    scheduledToday: staff.filter(s => s.shift.today).length,
    expiringCerts: staff.filter(s => 
      s.certifications.some(cert => cert.status === 'expiring')
    ).length
  };

  const statCards = [
    {
      title: 'Total Staff',
      value: stats.total,
      icon: 'ri-team-line',
      color: 'blue',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
      borderColor: 'border-blue-500/20'
    },
    {
      title: 'Active',
      value: stats.active,
      icon: 'ri-user-check-line',
      color: 'green',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-400',
      borderColor: 'border-green-500/20'
    },
    {
      title: 'Pending Invites',
      value: stats.pending,
      icon: 'ri-user-add-line',
      color: 'yellow',
      bgColor: 'bg-yellow-500/10',
      textColor: 'text-yellow-400',
      borderColor: 'border-yellow-500/20'
    },
    {
      title: 'Suspended',
      value: stats.suspended,
      icon: 'ri-user-forbid-line',
      color: 'red',
      bgColor: 'bg-red-500/10',
      textColor: 'text-red-400',
      borderColor: 'border-red-500/20'
    },
    {
      title: 'Scheduled Today',
      value: stats.scheduledToday,
      icon: 'ri-calendar-check-line',
      color: 'purple',
      bgColor: 'bg-purple-500/10',
      textColor: 'text-purple-400',
      borderColor: 'border-purple-500/20'
    },
    {
      title: 'Expiring Certs',
      value: stats.expiringCerts,
      icon: 'ri-alarm-warning-line',
      color: 'orange',
      bgColor: 'bg-orange-500/10',
      textColor: 'text-orange-400',
      borderColor: 'border-orange-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className={`${stat.bgColor} ${stat.borderColor} border rounded-xl p-4 hover:scale-105 transition-all duration-200`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${stat.bgColor} rounded-lg flex items-center justify-center border ${stat.borderColor}`}>
              <i className={`${stat.icon} ${stat.textColor} text-lg`}></i>
            </div>
            <div className="min-w-0 flex-1">
              <div className={`text-2xl font-bold ${stat.textColor}`}>
                {stat.value}
              </div>
              <div className="text-gray-400 text-sm font-medium truncate">
                {stat.title}
              </div>
            </div>
          </div>

          {/* Progress indicator for specific stats */}
          {stat.title === 'Active' && stats.total > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Activity Rate</span>
                <span>{Math.round((stats.active / stats.total) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(stats.active / stats.total) * 100}%` }}
                  transition={{ delay: 0.5, duration: 1 }}
                  className="bg-green-500 h-1.5 rounded-full"
                />
              </div>
            </div>
          )}

          {stat.title === 'Expiring Certs' && stat.value > 0 && (
            <div className="mt-2">
              <div className="text-xs text-orange-400 font-medium">
                Requires Attention
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
