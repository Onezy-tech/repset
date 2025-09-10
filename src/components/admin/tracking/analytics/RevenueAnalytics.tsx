'use client';

import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

interface RevenueAnalyticsProps {
  dateRange: string;
  compact?: boolean;
}

export default function RevenueAnalytics({ dateRange, compact = false }: RevenueAnalyticsProps) {
  const monthlyRevenueData = [
    { month: 'Jan', total: 2420000, memberships: 1815000, training: 363000, classes: 242000, equipment: 0 },
    { month: 'Feb', total: 2380000, memberships: 1785000, training: 357000, classes: 238000, equipment: 0 },
    { month: 'Mar', total: 2520000, memberships: 1890000, training: 378000, classes: 252000, equipment: 0 },
    { month: 'Apr', total: 2680000, memberships: 2010000, training: 402000, classes: 268000, equipment: 0 },
    { month: 'May', total: 2750000, memberships: 2062500, training: 412500, classes: 275000, equipment: 0 },
    { month: 'Jun', total: 2847320, memberships: 2156890, training: 423180, classes: 267250, equipment: 0 },
  ];

  const revenueSourcesData = [
    { name: 'Memberships', value: 2156890, color: '#ef4444' },
    { name: 'Personal Training', value: 423180, color: '#3b82f6' },
    { name: 'Classes', value: 267250, color: '#10b981' },
    { name: 'Merchandise', value: 45680, color: '#f59e0b' },
    { name: 'Day Passes', value: 32140, color: '#8b5cf6' },
  ];

  const dailyRevenueData = [
    { day: 'Mon', revenue: 9460, members: 145, training: 25 },
    { day: 'Tue', revenue: 9823, members: 152, training: 28 },
    { day: 'Wed', revenue: 9245, members: 143, training: 22 },
    { day: 'Thu', revenue: 10156, members: 158, training: 31 },
    { day: 'Fri', revenue: 9876, members: 149, training: 29 },
    { day: 'Sat', revenue: 11234, members: 167, training: 35 },
    { day: 'Sun', revenue: 8967, members: 134, training: 18 },
  ];

  const membershipTiersData = [
    { tier: 'Basic', revenue: 445230, members: 1535, avgPrice: 45 },
    { tier: 'Standard', revenue: 1356780, members: 6789, avgPrice: 78 },
    { tier: 'Premium', revenue: 987650, members: 4523, avgPrice: 145 },
    { tier: 'Elite', revenue: 367230, members: 892, avgPrice: 285 },
  ];

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Revenue Overview</h3>
            <p className="text-gray-400 text-sm">Monthly revenue trends</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-white">$2.85M</div>
            <div className="text-green-400 text-sm">+15.8% vs last month</div>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyRevenueData}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" tickFormatter={(value) => `$${value/1000000}M`} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#ef4444"
                strokeWidth={3}
                fill="url(#revenueGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Monthly Revenue Trend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Monthly Revenue Breakdown</h3>
            <p className="text-gray-400 text-sm">Revenue by source over time</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black text-white">$2.85M</div>
            <div className="text-green-400 text-sm">+15.8% vs last month</div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyRevenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" tickFormatter={(value) => `$${value/1000}k`} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
              />
              <Bar dataKey="memberships" stackId="a" fill="#ef4444" name="Memberships" />
              <Bar dataKey="training" stackId="a" fill="#3b82f6" name="Personal Training" />
              <Bar dataKey="classes" stackId="a" fill="#10b981" name="Classes" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Sources Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">Revenue Sources</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueSourcesData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {revenueSourcesData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {revenueSourcesData.map((source, index) => (
              <div key={index} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: source.color }}
                ></div>
                <div className="text-sm">
                  <div className="text-gray-300">{source.name}</div>
                  <div className="text-gray-500">${source.value.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Daily Revenue Pattern */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">Daily Revenue Pattern</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyRevenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="day" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" tickFormatter={(value) => `$${value}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#ef4444"
                  strokeWidth={3}
                  dot={{ fill: '#ef4444', strokeWidth: 2, r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Membership Tiers Revenue Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Membership Tier Revenue</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Tier</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Revenue</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Members</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Avg Price</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Contribution</th>
              </tr>
            </thead>
            <tbody>
              {membershipTiersData.map((tier, index) => {
                const contribution = (tier.revenue / 3156890) * 100;
                return (
                  <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${
                          tier.tier === 'Basic' ? 'bg-gray-500' :
                          tier.tier === 'Standard' ? 'bg-blue-500' :
                          tier.tier === 'Premium' ? 'bg-red-500' :
                          'bg-purple-500'
                        }`}></div>
                        <span className="text-white font-medium">{tier.tier}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right text-white font-medium">
                      ${tier.revenue.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">
                      {tier.members.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">
                      ${tier.avgPrice}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="text-green-400 font-medium">
                        {contribution.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}