'use client';

import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface FinancialBreakdownProps {
  dateRange: string;
  compact?: boolean;
}

export default function FinancialBreakdown({ dateRange, compact = false }: FinancialBreakdownProps) {
  const expenseBreakdownData = [
    { category: 'Staff Salaries', amount: 345230, color: '#ef4444' },
    { category: 'Rent & Utilities', amount: 156890, color: '#3b82f6' },
    { category: 'Equipment & Maintenance', amount: 89447, color: '#10b981' },
    { category: 'Marketing', amount: 45680, color: '#f59e0b' },
    { category: 'Insurance', amount: 28340, color: '#8b5cf6' },
    { category: 'Other Operating', amount: 24113, color: '#6b7280' },
  ];

  const monthlyProfitData = [
    { month: 'Jan', revenue: 2420000, expenses: 1890000, profit: 530000, margin: 21.9 },
    { month: 'Feb', revenue: 2380000, expenses: 1920000, profit: 460000, margin: 19.3 },
    { month: 'Mar', revenue: 2520000, expenses: 1940000, profit: 580000, margin: 23.0 },
    { month: 'Apr', revenue: 2680000, expenses: 1980000, profit: 700000, margin: 26.1 },
    { month: 'May', revenue: 2750000, expenses: 1995000, profit: 755000, margin: 27.5 },
    { month: 'Jun', revenue: 2847320, expenses: 1999700, profit: 847620, margin: 29.8 },
  ];

  const cashFlowData = [
    { week: 'Week 1', inflow: 712000, outflow: 456000, net: 256000 },
    { week: 'Week 2', week: 'Week 2', inflow: 698000, outflow: 489000, net: 209000 },
    { week: 'Week 3', inflow: 734000, outflow: 467000, net: 267000 },
    { week: 'Week 4', inflow: 703000, outflow: 587700, net: 115300 },
  ];

  const budgetVsActualData = [
    { category: 'Salaries', budget: 350000, actual: 345230, variance: -4770 },
    { category: 'Utilities', budget: 45000, actual: 48560, variance: 3560 },
    { category: 'Equipment', budget: 85000, actual: 89447, variance: 4447 },
    { category: 'Marketing', budget: 50000, actual: 45680, variance: -4320 },
    { category: 'Insurance', budget: 30000, actual: 28340, variance: -1660 },
    { category: 'Maintenance', budget: 40000, actual: 42180, variance: 2180 },
  ];

  const keyMetrics = [
    { label: 'Gross Profit Margin', value: '70.2%', change: '+2.4%', positive: true },
    { label: 'Net Profit Margin', value: '29.8%', change: '+3.1%', positive: true },
    { label: 'EBITDA', value: '$892,450', change: '+18.7%', positive: true },
    { label: 'Operating Ratio', value: '0.73', change: '-0.05', positive: true },
    { label: 'ROI', value: '23.6%', change: '+4.2%', positive: true },
    { label: 'Break-even Point', value: '8.2 days', change: '-1.1 days', positive: true },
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
            <h3 className="text-xl font-bold text-white mb-1">Financial Overview</h3>
            <p className="text-gray-400 text-sm">Profit margins and expenses</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-white">29.8%</div>
            <div className="text-green-400 text-sm">Net margin</div>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={expenseBreakdownData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={5}
                dataKey="amount"
              >
                {expenseBreakdownData.map((entry, index) => (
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
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Key Financial Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {keyMetrics.map((metric, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
            className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4"
          >
            <div className="text-gray-400 text-sm mb-1">{metric.label}</div>
            <div className="text-xl font-bold text-white mb-1">{metric.value}</div>
            <div className={`text-sm ${metric.positive ? 'text-green-400' : 'text-red-400'}`}>
              <i className={`${metric.positive ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} mr-1`}></i>
              {metric.change}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Monthly Profit Analysis */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Profit & Loss Analysis</h3>
            <p className="text-gray-400 text-sm">Monthly revenue, expenses and profit trends</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black text-white">$847,620</div>
            <div className="text-green-400 text-sm">Net profit this month</div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyProfitData}>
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
              <Bar dataKey="revenue" fill="#10b981" name="Revenue" />
              <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
              <Bar dataKey="profit" fill="#3b82f6" name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Expense Breakdown</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseBreakdownData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="amount"
                >
                  {expenseBreakdownData.map((entry, index) => (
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

          <div className="grid grid-cols-1 gap-2 mt-4">
            {expenseBreakdownData.map((expense, index) => {
              const percentage = (expense.amount / 689700) * 100;
              return (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: expense.color }}
                    ></div>
                    <span className="text-gray-300 text-sm">{expense.category}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-white font-medium">${expense.amount.toLocaleString()}</div>
                    <div className="text-gray-400 text-xs">{percentage.toFixed(1)}%</div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Cash Flow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Weekly Cash Flow</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashFlowData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="week" stroke="#9ca3af" />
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
                <Bar dataKey="inflow" fill="#10b981" name="Cash Inflow" />
                <Bar dataKey="outflow" fill="#ef4444" name="Cash Outflow" />
                <Bar dataKey="net" fill="#3b82f6" name="Net Cash Flow" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Budget vs Actual */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Budget vs Actual Performance</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Category</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Budget</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Actual</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Variance</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Performance</th>
              </tr>
            </thead>
            <tbody>
              {budgetVsActualData.map((item, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{item.category}</td>
                  <td className="py-4 px-4 text-right text-gray-300">
                    ${item.budget.toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-right text-white font-medium">
                    ${item.actual.toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${
                      item.variance < 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      ${Math.abs(item.variance).toLocaleString()}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      Math.abs(item.variance / item.budget) < 0.05 
                        ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                        : Math.abs(item.variance / item.budget) < 0.1
                        ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {Math.abs(item.variance / item.budget) < 0.05 ? 'On Track' :
                       Math.abs(item.variance / item.budget) < 0.1 ? 'Minor Var' : 'Off Track'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}