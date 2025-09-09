'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';

interface MemberProfileProps {
  memberId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface Member {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  joinDate: string | Date;
  dateOfBirth?: string | Date;
  address?: string;
  emergencyContact?: {
    name?: string;
    phone?: string;
    relationship?: string;
  };
  plan?: {
    id: string;
    name: string;
    price: number;
    duration: string;
  };
  subscription?: {
    status: 'active' | 'expired' | 'pending' | 'suspended' | 'inactive' | 'cancelled';
    startDate: string | Date;
    currentPeriodEnd?: string | Date;
    nextBilling?: string | Date;
  };
  lastCheckIn?: string | Date;
  totalVisits: number;
  classesThisWeek: number;
  hasMeasurements: boolean;
  hasDietPlan: boolean;
  hasRoutine: boolean;
  tags: string[];
  goals: string[];
  medicalNotes: string;
  recentPayments?: Array<{
    id: string;
    date: string | Date;
    amount: number;
    status: string;
    method: string;
  }>;
  recentAttendance?: Array<{
    date: string | Date;
    checkIn: string | Date;
    checkOut?: string | Date;
    duration: string;
  }>;
  measurements?: Array<{
    type: string;
    value: string;
    unit: string;
    date: string | Date;
    change: string;
  }>;
}

export default function MemberProfile({ memberId, isOpen, onClose }: MemberProfileProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const params = useParams();
  const gymId = params.gymId as string;

  // Fetch member data from API
  const { data: memberData, isLoading, error } = api.gym.members.getMemberById.useQuery(
    { gymId, memberId: memberId! },
    { enabled: !!memberId && !!gymId && isOpen }
  );

  // Return null if no memberId provided
  if (!memberId || !isOpen) return null;

  // Show loading state
  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 400 }}
        animate={{ opacity: 1, x: 0 }}
        className="fixed top-0 right-0 h-full w-full max-w-2xl bg-gray-900/95 backdrop-blur-xl border-l border-gray-800/50 shadow-2xl z-50 overflow-hidden flex items-center justify-center"
      >
        <div className="text-white">Loading member profile...</div>
      </motion.div>
    );
  }

  // Show error state
  if (error || !memberData?.success) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 400 }}
        animate={{ opacity: 1, x: 0 }}
        className="fixed top-0 right-0 h-full w-full max-w-2xl bg-gray-900/95 backdrop-blur-xl border-l border-gray-800/50 shadow-2xl z-50 overflow-hidden flex items-center justify-center"
      >
        <div className="text-red-400">Error loading member profile</div>
      </motion.div>
    );
  }

  const member = memberData.data as Member;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'ri-dashboard-line' },
    { id: 'subscription', label: 'Subscription', icon: 'ri-vip-crown-line' },
    { id: 'measurements', label: 'Measurements', icon: 'ri-ruler-line' },
    { id: 'profile', label: 'Profile', icon: 'ri-user-settings-line' }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'suspended': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const formatDate = (dateInput: string | Date | undefined | null) => {
    if (!dateInput) return 'N/A';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateInput: string | Date | undefined | null) => {
    if (!dateInput) return 'Never';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return formatDate(dateInput);
    }
  };

  const calculateAge = (birthDate: string | Date | undefined | null) => {
    if (!birthDate) return 'N/A';
    const today = new Date();
    const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const recentPayments = member.recentPayments || [];
  const attendanceData = member.recentAttendance || [];
  const measurements = member.measurements || [];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 400 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 400 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed top-0 right-0 h-full w-full max-w-2xl bg-gray-900/95 backdrop-blur-xl border-l border-gray-800/50 shadow-2xl z-50 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gray-800/50 border-b border-gray-700/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Member Profile</h2>
            <motion.button
              whileHover={{ scale: 1.05, rotate: 90 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            >
              <i className="ri-close-line text-xl"></i>
            </motion.button>
          </div>

          {/* Member Header */}
          <div className="flex items-center gap-4">
            <img
              src={member.avatar || '/gym-placeholder.svg'}
              alt={member.name}
              className="w-16 h-16 rounded-2xl object-cover"
            />
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="text-xl font-bold text-white">{member.name}</h3>
                <div className={`px-3 py-1 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                  {member.subscription?.status || 'expired'}
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-2">{member.email}</p>
              <div className="flex flex-wrap gap-2">
                {member.tags.map((tag: string) => (
                  <span key={tag} className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gray-800/30 border-b border-gray-700/50 px-6 overflow-x-auto">
          <div className="flex gap-1 py-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${activeTab === tab.id
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                  }`}
              >
                <i className={`${tab.icon} text-base`}></i>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-gray-800/30 rounded-xl p-4">
                      <div className="text-2xl font-bold text-white">{member.totalVisits}</div>
                      <div className="text-gray-400 text-sm">Total Visits</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-xl p-4">
                      <div className="text-2xl font-bold text-green-400">{member.classesThisWeek}</div>
                      <div className="text-gray-400 text-sm">Classes/Week</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-xl p-4">
                      <div className="text-2xl font-bold text-blue-400">{formatDateTime(member.lastCheckIn)}</div>
                      <div className="text-gray-400 text-sm">Last Check-in</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-xl p-4">
                      <div className="text-2xl font-bold text-purple-400">{formatDate(member.joinDate)}</div>
                      <div className="text-gray-400 text-sm">Member Since</div>
                    </div>
                  </div>

                  {/* Recent Activity */}
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-time-line text-green-400"></i>
                      Recent Activity
                    </h4>
                    <div className="space-y-3">
                      {attendanceData.length > 0 ? attendanceData.slice(0, 3).map((activity: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                              <i className="ri-login-circle-line text-green-400"></i>
                            </div>
                            <div>
                              <div className="text-white font-medium">Check-in</div>
                              <div className="text-gray-400 text-sm">{formatDate(activity.date)}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-white">{formatDateTime(activity.checkIn)}{activity.checkOut ? ` - ${formatDateTime(activity.checkOut)}` : ''}</div>
                            <div className="text-gray-400 text-sm">{activity.duration}</div>
                          </div>
                        </div>
                      )) : (
                        <div className="text-center text-gray-400 py-4">
                          No recent activity
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Current Programs */}
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-heart-pulse-line text-red-400"></i>
                      Current Programs
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                            <i className="ri-heart-pulse-line text-red-400"></i>
                          </div>
                          <div>
                            <div className="text-white font-medium">Strength Training Routine</div>
                            <div className="text-gray-400 text-sm">4 weeks, 3x per week</div>
                          </div>
                        </div>
                        <div className="text-green-400 text-sm">Active</div>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                            <i className="ri-restaurant-line text-orange-400"></i>
                          </div>
                          <div>
                            <div className="text-white font-medium">High Protein Diet Plan</div>
                            <div className="text-gray-400 text-sm">2400 kcal, 180g protein</div>
                          </div>
                        </div>
                        <div className="text-green-400 text-sm">Active</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subscription Tab */}
              {activeTab === 'subscription' && (
                <div className="space-y-6">
                  {/* Current Plan */}
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-vip-crown-line text-yellow-400"></i>
                      Current Plan
                    </h4>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="text-xl font-bold text-white">{member.plan?.name || 'No Plan'}</div>
                        <div className="text-gray-400">₹{member.plan?.price?.toLocaleString() || '0'}/{member.plan?.duration || 'N/A'}</div>
                      </div>
                      <div className={`px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                        {member.subscription?.status || 'expired'}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-gray-400 text-sm">Start Date</div>
                        <div className="text-white font-medium">{formatDate(member.subscription?.startDate)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Current Period End</div>
                        <div className="text-white font-medium">{formatDate(member.subscription?.currentPeriodEnd)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Next Billing</div>
                        <div className="text-white font-medium">{formatDate(member.subscription?.nextBilling)}</div>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                      <button className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg text-sm transition-all duration-200 whitespace-nowrap">
                        Change Plan
                      </button>
                      <button className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm transition-all duration-200 whitespace-nowrap">
                        Cancel Subscription
                      </button>
                    </div>
                  </div>

                  {/* Payment History */}
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-wallet-line text-green-400"></i>
                      Payment History
                    </h4>
                    <div className="space-y-3">
                      {recentPayments.length > 0 ? recentPayments.map((payment: any) => (
                        <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                              <i className="ri-check-line text-green-400"></i>
                            </div>
                            <div>
                              <div className="text-white font-medium">₹{payment.amount.toLocaleString()}</div>
                              <div className="text-gray-400 text-sm">{formatDate(payment.date)}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-green-400 text-sm capitalize">{payment.status}</div>
                            <div className="text-gray-400 text-xs uppercase">{payment.method}</div>
                          </div>
                        </div>
                      )) : (
                        <div className="text-center text-gray-400 py-4">
                          No payment history available
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Measurements Tab */}
              {activeTab === 'measurements' && (
                <div className="space-y-6">
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-ruler-line text-blue-400"></i>
                      Latest Measurements
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {measurements.length > 0 ? measurements.map((measurement: any, index: number) => (
                        <div key={index} className="bg-gray-800/50 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="text-white font-medium">{measurement.type}</h5>
                            <div className={`text-xs px-2 py-1 rounded-full ${parseFloat(measurement.change) > 0
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-red-500/20 text-red-400'
                              }`}>
                              {measurement.change > '0' ? '+' : ''}{measurement.change}
                            </div>
                          </div>
                          <div className="text-2xl font-bold text-white mb-1">
                            {measurement.value}{measurement.unit}
                          </div>
                          <div className="text-gray-400 text-sm">
                            Last updated: {formatDate(measurement.date)}
                          </div>
                        </div>
                      )) : (
                        <div className="text-center text-gray-400 py-8">
                          No measurements recorded yet
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-user-line text-blue-400"></i>
                      Personal Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-gray-400 text-sm">Full Name</div>
                        <div className="text-white font-medium">{member.name}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Age</div>
                        <div className="text-white font-medium">{calculateAge(member.dateOfBirth)} years</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Email</div>
                        <div className="text-white font-medium">{member.email}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Phone</div>
                        <div className="text-white font-medium">{member.phone || 'N/A'}</div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="text-gray-400 text-sm">Address</div>
                        <div className="text-white font-medium">{member.address || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-phone-line text-red-400"></i>
                      Emergency Contact
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-gray-400 text-sm">Name</div>
                        <div className="text-white font-medium">{member.emergencyContact?.name || 'N/A'}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Phone</div>
                        <div className="text-white font-medium">{member.emergencyContact?.phone || 'N/A'}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Relationship</div>
                        <div className="text-white font-medium">{member.emergencyContact?.relationship || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-target-line text-green-400"></i>
                      Fitness Goals
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {member.goals.map((goal: string, index: number) => (
                        <span key={index} className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">
                          {goal}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                      <i className="ri-heart-line text-red-400"></i>
                      Medical Notes
                    </h4>
                    <div className="text-gray-300">{member.medicalNotes}</div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}