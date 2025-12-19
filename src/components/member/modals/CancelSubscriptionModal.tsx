'use client';

import type { GymSubscriptionWithDetails } from '@/types/subscription';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';

interface CancelSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: GymSubscriptionWithDetails;
  onConfirmCancel: (reason: string, feedback?: string) => Promise<void>;
  isLoading?: boolean;
  error?: string | null;
}

export default function CancelSubscriptionModal({ 
  isOpen, 
  onClose, 
  subscription, 
  onConfirmCancel,
  isLoading: externalLoading = false,
  error: externalError = null
}: CancelSubscriptionModalProps) {
  const [selectedReason, setSelectedReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Use external loading state if provided, otherwise use internal state
  const isLoading = externalLoading || isProcessing;

  const cancellationReasons = [
    { id: 'too_expensive', label: 'Too expensive', icon: 'ri-money-dollar-circle-line' },
    { id: 'not_using', label: 'Not using enough', icon: 'ri-time-line' },
    { id: 'technical_issues', label: 'Technical issues', icon: 'ri-bug-line' },
    { id: 'moving', label: 'Moving/Relocating', icon: 'ri-map-pin-line' },
    { id: 'health_reasons', label: 'Health reasons', icon: 'ri-heart-pulse-line' },
    { id: 'other', label: 'Other reason', icon: 'ri-more-line' }
  ];

  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleCancel = async () => {
    if (!selectedReason) return;
    
    setIsProcessing(true);
    try {
      await onConfirmCancel(selectedReason, feedback);
      // Modal will be closed by parent component on success
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to cancel subscription:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setSelectedReason('');
      setFeedback('');
      onClose();
    }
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
            className="bg-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-red-600/20 rounded-xl flex items-center justify-center">
                    <i className="ri-close-circle-line text-red-400 text-xl"></i>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Cancel Subscription</h2>
                    <p className="text-gray-400">We're sorry to see you go</p>
                  </div>
                </div>
                <button 
                  onClick={handleClose}
                  disabled={isLoading}
                  className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center text-gray-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Warning Notice */}
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <i className="ri-alert-line text-yellow-500 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-medium text-yellow-500 mb-2">Before you cancel</p>
                    <div className="text-sm text-gray-300 space-y-1">
                      <p>• You'll lose access to all premium features</p>
                      <p>• Your subscription will remain active until {formatDate(subscription.currentPeriodEnd)}</p>
                      <p>• You can reactivate anytime before the end date</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Current Plan Info */}
              <div className="bg-gray-700/30 rounded-xl p-4">
                <h3 className="text-white font-semibold mb-3">Current Plan</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{subscription.plan.name}</p>
                    <p className="text-gray-400 text-sm">{subscription.gym.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-semibold">${subscription.plan.price}</p>
                    <p className="text-gray-400 text-sm">per month</p>
                  </div>
                </div>
              </div>

              {/* Cancellation Reason */}
              <div>
                <h3 className="text-white font-semibold mb-4">Why are you cancelling?</h3>
                <div className="space-y-3">
                  {cancellationReasons.map((reason) => (
                    <label 
                      key={reason.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedReason === reason.id
                          ? 'bg-red-600/10 border-red-600/30 text-white'
                          : 'bg-gray-700/30 border-gray-600/50 text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancellation_reason"
                        value={reason.id}
                        checked={selectedReason === reason.id}
                        onChange={(e) => setSelectedReason(e.target.value)}
                        className="sr-only"
                      />
                      <i className={`${reason.icon} text-lg ${
                        selectedReason === reason.id ? 'text-red-400' : 'text-gray-400'
                      }`}></i>
                      <span className="flex-1">{reason.label}</span>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedReason === reason.id
                          ? 'border-red-400 bg-red-400'
                          : 'border-gray-500'
                      }`}>
                        {selectedReason === reason.id && (
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Additional Feedback */}
              <div>
                <label className="block text-white font-semibold mb-3">
                  Additional feedback (optional)
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Help us improve by sharing more details..."
                  className="w-full bg-gray-700/50 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 resize-none focus:outline-none focus:border-red-500 transition-colors"
                  rows={3}
                  disabled={isLoading}
                />
              </div>

              {/* Error Display */}
              {externalError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <i className="ri-error-warning-line text-red-400 text-lg mt-0.5"></i>
                    <div>
                      <p className="font-medium text-red-400 mb-2">Cancellation Failed</p>
                      <p className="text-sm text-gray-300">{externalError}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Alternative Options */}
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <i className="ri-lightbulb-line text-blue-400 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-medium text-blue-400 mb-2">Consider these alternatives</p>
                    <div className="text-sm text-gray-300 space-y-1">
                      <p>• Pause your subscription for up to 3 months</p>
                      <p>• Switch to a more affordable plan</p>
                      <p>• Contact support for personalized assistance</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-gray-700">
              <div className="flex gap-3">
                <button 
                  onClick={handleClose}
                  disabled={isLoading}
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium transition-colors disabled:opacity-50"
                >
                  Keep My Plan
                </button>
                <button 
                  onClick={handleCancel}
                  disabled={!selectedReason || isLoading}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Processing...
                    </>
                  ) : (
                    'Cancel Subscription'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
