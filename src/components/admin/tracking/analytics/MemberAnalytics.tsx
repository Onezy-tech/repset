
'use client';

import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';

interface MemberAnalyticsProps {
  dateRange: string;
  compact?: boolean;
}

export default function MemberAnalytics({
  dateRange,
  compact = false,
}: MemberAnalyticsProps) {
  const memberGrowthData = [
    { month: 'Jan', total: 11245, new: 234, churned: 45, net: 189 },
    { month: 'Feb', total: 11380, new: 187, churned: 52, net: 135 },
    { month: 'Mar', total: 11631, new: 289, churned: 38, net: 251 },
    { month: 'Apr', total: 11943, new: 356, churned: 44, net: 312 },
    { month: 'May', total: 12316, new: 412, churned: 39, net: 373 },
    { month: 'Jun', total: 12847, new: 578, churned: 47, net: 531 },
  ];

  const memberDemographicsData = [
    { age: '18-25', count: 2569, percentage: 20.0 },
    { age: '26-35', count: 4211, percentage: 32.8 },
    { age: '36-45', count: 3462, percentage: 26.9 },
    { age: '46-55', count: 1927, percentage: 15.0 },
    { age: '56+', count: 678, percentage: 5.3 },
  ];

  const membershipTypeData = [
    { name: 'Basic', value: 1535, color: '#6b7280' },
    { name: 'Standard', value: 6789, color: '#3b82f6' },
    { name: 'Premium', value: 4523, color: '#ef4444' },
  ];

  const retentionData = [
    { month: 'Month 1', rate: 95 },
    { month: 'Month 3', rate: 87 },
    { month: 'Month 6', rate: 78 },
    { month: 'Month 12', rate: 65 },
    { month: 'Month 24', rate: 45 },
    { month: 'Month 36', rate: 32 },
  ];

  const checkInFrequencyData = [
    {
      frequency: '5+ times/week',
      members: 2154,
      percentage: 16.8,
    },
    { frequency: '3-4 times/week', members: 4981, percentage: 38.8 },
    { frequency: '1-2 times/week', members: 3847, percentage: 29.9 },
    { frequency: 'Less than weekly', members: 1865, percentage: 14.5 },
  ];

  const memberSatisfactionData = [
    {
      category: 'Equipment Quality',
      score: 4.6,
      responses: 2847,
    },
    { category: 'Cleanliness', score: 4.8, responses: 2941 },
    {
      category: 'Staff Friendliness',
      score: 4.7,
      responses: 2753,
    },
    { category: 'Class Variety', score: 4.2, responses: 2234 },
    { category: 'Value for Money', score: 4.4, responses: 2892 },
    {
      category: 'Overall Experience',
      score: 4.5,
      responses: 3012,
    },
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
            <h3 className="text-xl font-bold text-white mb-1">Member Growth</h3>
            <p className="text-gray-400 text-sm">Monthly member acquisition</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-white">12,847</div>
            <div className="text-green-400 text-sm">+531 this month</div>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={memberGrowthData}>
              <defs>
                <linearGradient
                  id="memberGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff',
                }}
                formatter={(value: number) => [
                  value.toLocaleString(),
                  'Members',
                ]}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={3}
                fill="url(#memberGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Member Growth Trend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">
              Member Growth Analysis
            </h3>
            <p className="text-gray-400 text-sm">
              New members vs churn over time
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black text-white">12,847</div>
            <div className="text-green-400 text-sm">
              +531 net growth this month
            </div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={memberGrowthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="new" fill="#10b981" name="New Members" />
              <Bar dataKey="churned" fill="#ef4444" name="Churned" />
              <Bar dataKey="net" fill="#3b82f6" name="Net Growth" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Member Demographics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">
            Age Demographics
          </h3>

          <div className="space-y-4">
            {memberDemographicsData.map((demo, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-white font-medium">{demo.age}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${demo.percentage}%` }}
                    ></div>
                  </div>
                  <div className="text-gray-300 text-sm w-16 text-right">
                    {demo.count.toLocaleString()}
                  </div>
                  <div className="text-gray-400 text-sm w-10 text-right">
                    {demo.percentage}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Membership Types */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">
            Membership Distribution
          </h3>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={membershipTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {membershipTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                  formatter={(value: number) => [
                    value.toLocaleString(),
                    'Members',
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 gap-2 mt-4">
            {membershipTypeData.map((type, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: type.color }}
                  ></div>
                  <span className="text-gray-300">{type.name}</span>
                </div>
                <span className="text-white font-medium">
                  {type.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Retention Rate */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">
          Member Retention Rate
        </h3>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={retentionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis
                stroke="#9ca3af"
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff',
                }}
                formatter={(value: number) => [
                  `${value}%`,
                  'Retention Rate',
                ]}
              />
              <Line
                type="monotone"
                dataKey="rate"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Check-in Frequency */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">
            Check-in Frequency
          </h3>

          <div className="space-y-4">
            {checkInFrequencyData.map((freq, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="text-gray-300">{freq.frequency}</div>
                <div className="flex items-center gap-3">
                  <div className="w-24 bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${freq.percentage * 2.5}%` }}
                    ></div>
                  </div>
                  <div className="text-white font-medium w-16 text-right">
                    {freq.members.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Member Satisfaction */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">
            Member Satisfaction
          </h3>

          <div className="space-y-4">
            {memberSatisfactionData.map((sat, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 text-sm">{sat.category}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400 font-medium">{sat.score}</span>
                    <span className="text-gray-500 text-xs">
                      ({sat.responses})
                    </span>
                  </div>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div
                    className="bg-yellow-400 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${(sat.score / 5) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
