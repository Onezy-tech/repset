'use client';

import type { GymSubscriptionWithDetails } from '@/types/subscription';
import { AnimatePresence, motion } from 'framer-motion';

interface PlanDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: GymSubscriptionWithDetails;
}

export default function PlanDetailsModal({ isOpen, onClose, subscription }: PlanDetailsModalProps) {
  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center">
                    <i className="ri-vip-crown-line text-white text-xl"></i>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{subscription.plan.name}</h2>
                    <p className="text-gray-400">Plan Details & Information</p>
                  </div>
                </div>
                <button 
                  onClick={onClose}
                  className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-gray-300 hover:text-white transition-colors"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Plan Overview */}
              <div className="bg-gray-700/30 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Plan Overview</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Plan Name</p>
                    <p className="text-white font-medium">{subscription.plan.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Monthly Price</p>
                    <p className="text-white font-medium">{formatCurrency(subscription.plan.price)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Duration</p>
                    <p className="text-white font-medium">{subscription.plan.durationDays} days</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Status</p>
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                      subscription.status === 'ACTIVE' 
                        ? 'text-green-400 bg-green-400/10 border border-green-400/20'
                        : subscription.status === 'INACTIVE'
                        ? 'text-yellow-400 bg-yellow-400/10 border border-yellow-400/20'
                        : subscription.status === 'EXPIRED'
                        ? 'text-red-400 bg-red-400/10 border border-red-400/20'
                        : 'text-gray-400 bg-gray-400/10 border border-gray-400/20'
                    }`}>
                      {subscription.status === 'ACTIVE' && <i className="ri-check-circle-fill"></i>}
                      {subscription.status === 'INACTIVE' && <i className="ri-pause-circle-fill"></i>}
                      {subscription.status === 'EXPIRED' && <i className="ri-close-circle-fill"></i>}
                      {subscription.status === 'CANCELLED' && <i className="ri-stop-circle-fill"></i>}
                      {subscription.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Subscription Dates */}
              <div className="bg-gray-700/30 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Important Dates</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-600/50">
                    <div className="flex items-center gap-3">
                      <i className="ri-calendar-check-line text-green-400"></i>
                      <div>
                        <p className="text-white font-medium">Subscription Started</p>
                        <p className="text-sm text-gray-400">When your membership began</p>
                      </div>
                    </div>
                    <p className="text-white font-medium">{formatDate(subscription.startDate)}</p>
                  </div>
                  
                  <div className="flex items-center justify-between py-3 border-b border-gray-600/50">
                    <div className="flex items-center gap-3">
                      <i className="ri-calendar-event-line text-blue-400"></i>
                      <div>
                        <p className="text-white font-medium">Current Period Ends</p>
                        <p className="text-sm text-gray-400">When your current billing period expires</p>
                      </div>
                    </div>
                    <p className="text-white font-medium">{formatDate(subscription.currentPeriodEnd)}</p>
                  </div>
                  
                  <div className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <i className="ri-calendar-todo-line text-yellow-400"></i>
                      <div>
                        <p className="text-white font-medium">Next Billing Date</p>
                        <p className="text-sm text-gray-400">When you'll be charged next</p>
                      </div>
                    </div>
                    <p className="text-white font-medium">{formatDate(subscription.nextBillingAt)}</p>
                  </div>
                </div>
              </div>

              {/* Plan Benefits */}
              <div className="bg-gray-700/30 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Plan Benefits</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {subscription.plan.benefits?.map((benefit, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <i className="ri-check-line text-green-400 text-sm"></i>
                      <span className="text-gray-300">{benefit}</span>
                    </div>
                  )) || (
                    <div className="text-gray-400">No benefits listed</div>
                  )}
                </div>
              </div>

              {/* Gym Information */}
              <div className="bg-gray-700/30 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Gym Information</h3>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center">
                    <i className="ri-building-line text-white text-2xl"></i>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-white">{subscription.gym.name}</p>
                    <p className="text-gray-400">Gym ID: {subscription.gym.slug}</p>
                  </div>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="bg-gray-700/30 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Terms & Conditions</h3>
                <div className="space-y-3 text-sm text-gray-300">
                  <div className="flex items-start gap-3">
                    <i className="ri-information-line text-blue-400 mt-0.5"></i>
                    <p>Your subscription automatically renews at the end of each billing period unless cancelled.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <i className="ri-information-line text-blue-400 mt-0.5"></i>
                    <p>You can cancel your subscription at any time. Access continues until the end of your current billing period.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <i className="ri-information-line text-blue-400 mt-0.5"></i>
                    <p>Plan changes take effect at the start of your next billing cycle.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <i className="ri-information-line text-blue-400 mt-0.5"></i>
                    <p>Refunds are processed according to our refund policy. Contact support for assistance.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 bg-gray-800 border-t border-gray-700 p-6 rounded-b-2xl">
              <div className="flex gap-3">
                <button 
                  onClick={onClose}
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium transition-colors"
                >
                  Close
                </button>
                <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors">
                  Manage Plan
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
