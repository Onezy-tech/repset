'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface SubscriptionManagementModalProps {
  isOpen: boolean;
  memberId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface SubscriptionFormData {
  planId: string;
  startDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PAUSED' | 'EXPIRED' | 'CANCELLED';
  autoRenewal: boolean;
  gracePeriodDays: number;
  notes?: string;
}

interface ExtensionFormData {
  extensionDays: number;
  reason: string;
}

interface StatusChangeFormData {
  status: 'ACTIVE' | 'INACTIVE' | 'PAUSED' | 'EXPIRED' | 'CANCELLED';
  reason: string;
  suspensionReason?: string;
  cancellationReason?: string;
}

interface EditOutstandingFormData {
  outstandingAmount: number;
  reason: string;
}

interface RenewSubscriptionFormData {
  newPlanId: string;
  reason: string;
}

interface PaymentFormData {
  amount: number;
  paymentType: 'CASH' | 'BANK_TRANSFER' | 'UPI' | 'CARD' | 'CHEQUE' | 'ONLINE' | 'OTHER';
  discount?: {
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    reason?: string;
  };
  notes?: string;
  receiptNumber?: string;
}

type ModalMode = 'create' | 'edit' | 'extend' | 'status' | 'history' | 'view' | 'editOutstanding' | 'renew' | 'payment';

export default function SubscriptionManagementModal({
  isOpen,
  memberId,
  onClose,
  onSuccess
}: SubscriptionManagementModalProps) {
  const [mode, setMode] = useState<ModalMode>('view');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<string | null>(null);

  // Form states
  const [subscriptionForm, setSubscriptionForm] = useState<SubscriptionFormData>({
    planId: '',
    startDate: new Date().toISOString().split('T')[0] || new Date().toISOString().substring(0, 10),
    status: 'ACTIVE',
    autoRenewal: false,
    gracePeriodDays: 0,
    notes: ''
  });

  const [extensionForm, setExtensionForm] = useState<ExtensionFormData>({
    extensionDays: 30,
    reason: ''
  });

  const [statusForm, setStatusForm] = useState<StatusChangeFormData>({
    status: 'ACTIVE',
    reason: '',
    suspensionReason: '',
    cancellationReason: ''
  });

  const [editOutstandingForm, setEditOutstandingForm] = useState<EditOutstandingFormData>({
    outstandingAmount: 0,
    reason: ''
  });

  const [renewForm, setRenewForm] = useState<RenewSubscriptionFormData>({
    newPlanId: '',
    reason: ''
  });

  const [paymentForm, setPaymentForm] = useState<PaymentFormData>({
    amount: 0,
    paymentType: 'CASH',
    notes: '',
    receiptNumber: ''
  });

  const params = useParams();
  const gymId = params?.gymId as string;

  // Helper function to calculate financials from payments (matches FinancialCalculationService logic)
  const calculateFinancials = (subscription: any) => {
    if (!subscription || !subscription.payments) {
      return { totalPaid: 0, outstandingAmount: subscription?.plan?.price || 0, totalDiscounts: 0, isFullyPaid: false };
    }

    // Filter only CAPTURED payments
    const capturedPayments = subscription.payments.filter((p: any) => p.status === 'CAPTURED');

    // Calculate total paid (sum of finalAmount, fallback to amount)
    const totalPaid = capturedPayments.reduce((sum: number, p: any) => {
      return sum + (p.finalAmount ?? p.amount);
    }, 0);

    // Calculate total discounts
    const totalDiscounts = capturedPayments.reduce((sum: number, p: any) => {
      return sum + (p.discountAmount ?? 0);
    }, 0);

    // Calculate outstanding amount: max(0, plan_price - total_paid - total_discounts)
    // Discounts reduce the amount owed, so they should be subtracted from outstanding
    const planPrice = subscription.plan?.price || 0;
    const outstandingAmount = Math.max(0, planPrice - totalPaid - totalDiscounts);

    // Round to 2 decimal places to avoid floating point precision issues
    const roundedTotalPaid = Math.round(totalPaid * 100) / 100;
    const roundedOutstanding = Math.round(outstandingAmount * 100) / 100;
    const roundedDiscounts = Math.round(totalDiscounts * 100) / 100;

    return {
      totalPaid: roundedTotalPaid,
      outstandingAmount: roundedOutstanding,
      totalDiscounts: roundedDiscounts,
      isFullyPaid: roundedOutstanding <= 0.01 // Use tolerance-based comparison (within 1 paisa)
    };
  };

  // API queries
  const { data: memberData, isLoading: memberLoading } = api.gym.members.getMemberById.useQuery(
    { gymId, memberId: memberId || '' },
    { enabled: !!gymId && !!memberId }
  );

  const { data: plansData, isLoading: plansLoading } = api.gym.plans.getAll.useQuery(
    gymId,
    { enabled: !!gymId }
  );

  const { data: subscriptionsData, isLoading: subscriptionsLoading, refetch: refetchSubscriptions } = api.gym.subscriptionManagement.getGymSubscriptions.useQuery(
    {
      gymId,
      filters: { memberProfileId: memberId || undefined },
      pagination: { page: 1, limit: 10 }
    },
    { enabled: !!gymId && !!memberId }
  );

  const { data: subscriptionHistory, isLoading: historyLoading, refetch: refetchHistory } = api.gym.subscriptionManagement.getSubscriptionHistory.useQuery(
    { gymId, subscriptionId: selectedSubscriptionId || '' },
    { enabled: !!gymId && !!selectedSubscriptionId }
  );

  // API mutations
  const createSubscriptionMutation = api.gym.subscriptionManagement.createSubscription.useMutation({
    onSuccess: () => {
      toast.success('Subscription created successfully');
      refetchSubscriptions();
      onSuccess();
      handleClose();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create subscription');
    }
  });

  const updateStatusMutation = api.gym.subscriptionManagement.updateSubscriptionStatus.useMutation({
    onSuccess: () => {
      toast.success('Subscription status updated successfully');
      refetchSubscriptions();
      refetchHistory();
      onSuccess();
      setMode('view');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update subscription status');
    }
  });

  const extendSubscriptionMutation = api.gym.subscriptionManagement.extendSubscription.useMutation({
    onSuccess: () => {
      toast.success('Subscription extended successfully');
      refetchSubscriptions();
      refetchHistory();
      onSuccess();
      setMode('view');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to extend subscription');
    }
  });

  const cancelSubscriptionMutation = api.gym.subscriptionManagement.cancelSubscription.useMutation({
    onSuccess: () => {
      toast.success('Subscription cancelled successfully');
      refetchSubscriptions();
      refetchHistory();
      onSuccess();
      setMode('view');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to cancel subscription');
    }
  });

  const recordPaymentMutation = api.gym.paymentManagement.recordPayment.useMutation({
    onSuccess: () => {
      toast.success('Payment recorded successfully! Subscription updated.');
      refetchSubscriptions();
      onSuccess();
      setMode('view');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to record payment');
    }
  });



  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen && memberId) {
      setMode('view');
      setSelectedSubscriptionId(null);
      resetForms();
    }
  }, [isOpen, memberId]);

  // Set selected subscription when subscriptions load
  useEffect(() => {
    if (subscriptionsData?.data?.subscriptions && subscriptionsData.data.subscriptions.length > 0) {
      const activeSubscription = subscriptionsData.data.subscriptions.find(
        sub => sub.status === 'ACTIVE'
      ) || subscriptionsData.data.subscriptions[0];

      if (activeSubscription) {
        setSelectedSubscriptionId(activeSubscription.id);
      }
    }
  }, [subscriptionsData]);

  const resetForms = () => {
    setSubscriptionForm({
      planId: '',
      startDate: new Date().toISOString().split('T')[0] || new Date().toISOString().substring(0, 10),
      status: 'ACTIVE',
      autoRenewal: false,
      gracePeriodDays: 0,
      notes: ''
    });
    setExtensionForm({
      extensionDays: 30,
      reason: ''
    });
    setStatusForm({
      status: 'ACTIVE',
      reason: '',
      suspensionReason: '',
      cancellationReason: ''
    });
    setEditOutstandingForm({
      outstandingAmount: 0,
      reason: ''
    });
    setRenewForm({
      newPlanId: '',
      reason: ''
    });
    setPaymentForm({
      amount: 0,
      paymentType: 'CASH',
      notes: '',
      receiptNumber: ''
    });
  };

  const handleClose = () => {
    setMode('view');
    setSelectedSubscriptionId(null);
    resetForms();
    onClose();
  };

  const handleCreateSubscription = async () => {
    if (!memberId || !subscriptionForm.planId) {
      toast.error('Please select a plan');
      return;
    }

    setIsLoading(true);
    try {
      await createSubscriptionMutation.mutateAsync({
        gymId,
        memberProfileId: memberId,
        planId: subscriptionForm.planId,
        startDate: new Date(subscriptionForm.startDate),
        autoRenewal: subscriptionForm.autoRenewal,
        gracePeriodDays: subscriptionForm.gracePeriodDays
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedSubscriptionId || !statusForm.reason) {
      toast.error('Please provide a reason for the status change');
      return;
    }

    setIsLoading(true);
    try {
      if (statusForm.status === 'CANCELLED') {
        await cancelSubscriptionMutation.mutateAsync({
          gymId,
          subscriptionId: selectedSubscriptionId,
          reason: statusForm.cancellationReason || statusForm.reason
        });
      } else {
        await updateStatusMutation.mutateAsync({
          gymId,
          subscriptionId: selectedSubscriptionId,
          status: statusForm.status,
          reason: statusForm.reason,
          suspensionReason: statusForm.suspensionReason,
          cancellationReason: statusForm.cancellationReason
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtendSubscription = async () => {
    if (!selectedSubscriptionId || !extensionForm.reason || extensionForm.extensionDays <= 0) {
      toast.error('Please provide extension days and reason');
      return;
    }

    setIsLoading(true);
    try {
      await extendSubscriptionMutation.mutateAsync({
        gymId,
        subscriptionId: selectedSubscriptionId,
        extensionDays: extensionForm.extensionDays,
        reason: extensionForm.reason
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Note: The following handlers are commented out as the backend endpoints were removed in Task 7
  // These methods (recalculateSubscription, updateOutstanding, upgradeSubscription) are no longer supported
  // Financial calculations are now done dynamically via FinancialCalculationService
  // Plan changes are scheduled for next billing cycle via schedulePlanChange endpoint

  /*
  const handleRecalculateSubscription = async () => {
    if (!selectedSubscriptionId) {
      toast.error('No subscription selected');
      return;
    }

    setIsLoading(true);
    try {
      await recalculateSubscriptionMutation.mutateAsync({
        gymId,
        subscriptionId: selectedSubscriptionId
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateOutstanding = async () => {
    if (!selectedSubscriptionId || !editOutstandingForm.reason) {
      toast.error('Please provide a reason for the outstanding amount change');
      return;
    }

    if (editOutstandingForm.outstandingAmount < 0) {
      toast.error('Outstanding amount cannot be negative');
      return;
    }

    setIsLoading(true);
    try {
      await updateOutstandingMutation.mutateAsync({
        gymId,
        subscriptionId: selectedSubscriptionId,
        outstandingAmount: editOutstandingForm.outstandingAmount,
        reason: editOutstandingForm.reason
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgradeSubscription = async () => {
    if (!selectedSubscriptionId || !upgradeForm.newPlanId || !upgradeForm.reason) {
      toast.error('Please select a new plan and provide a reason');
      return;
    }

    setIsLoading(true);
    try {
      await upgradeSubscriptionMutation.mutateAsync({
        gymId,
        subscriptionId: selectedSubscriptionId,
        newPlanId: upgradeForm.newPlanId,
        reason: upgradeForm.reason
      });
    } finally {
      setIsLoading(false);
    }
  };
  */

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'inactive': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'suspended': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'cancelled': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'ri-checkbox-circle-line';
      case 'expired': return 'ri-close-circle-line';
      case 'inactive': return 'ri-pause-circle-line';
      case 'suspended': return 'ri-forbid-line';
      case 'cancelled': return 'ri-close-circle-line';
      default: return 'ri-question-line';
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
    if (!dateInput) return 'N/A';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const currentSubscription = subscriptionsData?.data?.subscriptions?.find(
    sub => sub.id === selectedSubscriptionId
  );

  const hasActiveSubscription = subscriptionsData?.data?.subscriptions?.some(
    sub => sub.status === 'ACTIVE'
  );

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-7xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden shadow-2xl mx-2 sm:mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-gray-900/95 backdrop-blur-sm border-b border-gray-800 z-20">
            <div className="flex items-center justify-between p-4 sm:p-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-vip-crown-line text-xl sm:text-2xl text-purple-400"></i>
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                    Subscription Management
                  </h2>
                  <p className="text-gray-400 text-xs sm:text-sm truncate">
                    {memberData?.data?.name || 'Loading...'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-200 flex-shrink-0"
              >
                <i className="ri-close-line text-lg sm:text-xl"></i>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col lg:flex-row h-[calc(95vh-80px)] sm:h-[calc(90vh-120px)]">
            {/* Sidebar */}
            <div className="lg:w-80 border-b lg:border-b-0 lg:border-r border-gray-800 p-3 sm:p-6 overflow-y-auto flex-shrink-0">
              <div className="lg:sticky lg:top-0">
                {/* Mode Navigation */}
                <div className="mb-4 sm:mb-6">
                  <h3 className="text-sm font-medium text-gray-400 mb-3 lg:hidden">Actions</h3>
                  <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
                    <button
                      onClick={() => setMode('view')}
                      className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'view'
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                    >
                      <i className="ri-eye-line text-sm lg:text-base"></i>
                      <span className="text-xs lg:text-sm">View Subscriptions</span>
                    </button>

                    {!hasActiveSubscription && (
                      <button
                        onClick={() => setMode('create')}
                        className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'create'
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                          }`}
                      >
                        <i className="ri-add-line text-sm lg:text-base"></i>
                        <span className="text-xs lg:text-sm">Create Subscription</span>
                      </button>
                    )}

                    {currentSubscription && (
                      <>
                        {currentSubscription.status === 'ACTIVE' && calculateFinancials(currentSubscription).outstandingAmount > 0 && (
                          <button
                            onClick={() => {
                              setPaymentForm(prev => ({
                                ...prev,
                                amount: calculateFinancials(currentSubscription).outstandingAmount
                              }));
                              setMode('payment');
                            }}
                            className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'payment'
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                              }`}
                          >
                            <i className="ri-money-dollar-circle-line text-sm lg:text-base"></i>
                            <span className="text-xs lg:text-sm">Collect Payment</span>
                          </button>
                        )}

                        <button
                          onClick={() => setMode('status')}
                          className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'status'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                            }`}
                        >
                          <i className="ri-settings-line text-sm lg:text-base"></i>
                          <span className="text-xs lg:text-sm">Change Status</span>
                        </button>

                        {currentSubscription.status === 'ACTIVE' && (
                          <button
                            onClick={() => setMode('extend')}
                            className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'extend'
                              ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                              : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                              }`}
                          >
                            <i className="ri-time-line text-sm lg:text-base"></i>
                            <span className="text-xs lg:text-sm">Extend</span>
                          </button>
                        )}

                        {currentSubscription && currentSubscription.status === 'EXPIRED' && (
                          <button
                            onClick={() => setMode('renew')}
                            className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'renew'
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                              }`}
                          >
                            <i className="ri-refresh-line text-sm lg:text-base"></i>
                            <span className="text-xs lg:text-sm">Renew</span>
                          </button>
                        )}

                        <button
                          onClick={() => setMode('history')}
                          className={`flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-xl text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 lg:w-full ${mode === 'history'
                            ? 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                            }`}
                        >
                          <i className="ri-history-line text-sm lg:text-base"></i>
                          <span className="text-xs lg:text-sm">History</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Subscription List */}
                {subscriptionsData?.data?.subscriptions && subscriptionsData.data.subscriptions.length > 0 && (
                  <div className="hidden lg:block">
                    <h3 className="text-sm font-medium text-gray-400 mb-3">Current Subscriptions</h3>
                    <div className="space-y-2">
                      {subscriptionsData.data.subscriptions.map((subscription) => (
                        <button
                          key={subscription.id}
                          onClick={() => setSelectedSubscriptionId(subscription.id)}
                          className={`w-full p-3 rounded-xl border text-left transition-all duration-200 ${selectedSubscriptionId === subscription.id
                            ? 'bg-purple-500/10 border-purple-500/30 text-white'
                            : 'bg-gray-800/30 border-gray-700/50 text-gray-300 hover:bg-gray-800/50'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm truncate pr-2">{subscription.plan.name}</span>
                            <div className={`px-2 py-1 rounded-full text-xs border flex-shrink-0 ${getStatusColor(subscription.status)}`}>
                              <i className={`${getStatusIcon(subscription.status)} mr-1`}></i>
                              {subscription.status}
                            </div>
                          </div>
                          <div className="text-xs text-gray-400">
                            Expires: {formatDate(subscription.currentPeriodEnd)}
                          </div>
                          <div className="text-xs text-gray-500">
                            ₹{subscription.plan.price.toLocaleString()}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-3 sm:p-6 overflow-y-auto">
              {memberLoading || subscriptionsLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin w-8 h-8 border-2 border-gray-600 border-t-purple-400 rounded-full"></div>
                  <span className="ml-3 text-gray-400">Loading...</span>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* View Mode */}
                  {mode === 'view' && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      {currentSubscription ? (
                        <>
                          {/* Current Subscription Details */}
                          <div className="bg-gray-800/30 rounded-xl p-6">
                            <h3 className="text-lg font-bold text-white mb-4">Current Subscription</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
                              <div>
                                <label className="text-sm text-gray-400">Plan</label>
                                <div className="text-white font-medium">{currentSubscription.plan.name}</div>
                                <div className="text-gray-400 text-sm">₹{currentSubscription.plan.price.toLocaleString()}</div>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Status</label>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm ${getStatusColor(currentSubscription.status)}`}>
                                  <i className={getStatusIcon(currentSubscription.status)}></i>
                                  {currentSubscription.status}
                                </div>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Start Date</label>
                                <div className="text-white">{formatDate(currentSubscription.startDate)}</div>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Expires</label>
                                <div className="text-white">{formatDate(currentSubscription.currentPeriodEnd)}</div>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Auto Renewal</label>
                                <div className="text-white">
                                  {currentSubscription.autoRenewal ? (
                                    <span className="text-green-400">Enabled</span>
                                  ) : (
                                    <span className="text-gray-400">Disabled</span>
                                  )}
                                </div>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Grace Period</label>
                                <div className="text-white">{currentSubscription.gracePeriodDays} days</div>
                              </div>
                            </div>

                            {/* Payment Summary */}
                            <div className="mt-6 pt-6 border-t border-gray-700">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="text-md font-medium text-white">Payment Summary</h4>
                                <div className="flex gap-2">
                                  {/* Recalculate button removed - financials are now calculated dynamically */}
                                  {/*
                                  <button
                                    onClick={handleRecalculateSubscription}
                                    disabled={isLoading}
                                    className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30 rounded-lg text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                  >
                                    <i className="ri-refresh-line"></i>
                                    Recalculate
                                  </button>
                                  */}
                                  {/* Edit Outstanding button removed - outstanding amounts are now calculated dynamically, not stored */}
                                  {/*
                                  <button
                                    onClick={() => {
                                      setEditOutstandingForm({
                                        outstandingAmount: currentSubscription.outstandingAmount,
                                        reason: ''
                                      });
                                      setMode('editOutstanding');
                                    }}
                                    className="px-3 py-1.5 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30 rounded-lg text-sm transition-all duration-200 flex items-center gap-2"
                                  >
                                    <i className="ri-edit-line"></i>
                                    Edit Outstanding
                                  </button>
                                  */}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                                <div>
                                  <label className="text-sm text-gray-400">Total Paid</label>
                                  <div className="text-green-400 font-medium">₹{calculateFinancials(currentSubscription).totalPaid.toLocaleString()}</div>
                                </div>
                                <div>
                                  <label className="text-sm text-gray-400">Outstanding</label>
                                  <div className="text-red-400 font-medium">₹{calculateFinancials(currentSubscription).outstandingAmount.toLocaleString()}</div>
                                </div>
                                <div>
                                  <label className="text-sm text-gray-400">Last Payment</label>
                                  <div className="text-white">{formatDate(currentSubscription.lastPaymentDate)}</div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Recent Payments */}
                          {currentSubscription.payments && currentSubscription.payments.length > 0 && (
                            <div className="bg-gray-800/30 rounded-xl p-6">
                              <h3 className="text-lg font-bold text-white mb-4">Recent Payments</h3>
                              <div className="space-y-3">
                                {currentSubscription.payments.slice(0, 5).map((payment) => (
                                  <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                                        <i className="ri-money-dollar-circle-line text-green-400"></i>
                                      </div>
                                      <div>
                                        <div className="text-white font-medium">₹{(payment.finalAmount || payment.amount).toLocaleString()}</div>
                                        <div className="text-gray-400 text-sm">{formatDateTime(payment.createdAt)}</div>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-green-400 text-sm font-medium">{payment.status}</div>
                                      <div className="text-gray-400 text-xs">{payment.paymentType}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-12">
                          <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i className="ri-vip-crown-line text-3xl text-gray-600"></i>
                          </div>
                          <h3 className="text-xl font-bold text-white mb-2">No Active Subscription</h3>
                          <p className="text-gray-400 mb-6">This member doesn't have an active subscription.</p>
                          <button
                            onClick={() => setMode('create')}
                            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg transition-all duration-200"
                          >
                            <i className="ri-add-line mr-2"></i>
                            Create Subscription
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Create Mode */}
                  {mode === 'create' && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Create New Subscription</h3>

                        <div className="space-y-4">
                          {/* Plan Selection */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Select Plan *
                            </label>
                            <select
                              value={subscriptionForm.planId}
                              onChange={(e) => setSubscriptionForm(prev => ({ ...prev, planId: e.target.value }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                            >
                              <option value="">Choose a plan...</option>
                              {plansData?.plans?.map((plan: any) => (
                                <option key={plan.id} value={plan.id}>
                                  {plan.name} - ₹{plan.price.toLocaleString()} ({plan.durationDays} days)
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Start Date */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Start Date
                            </label>
                            <input
                              type="date"
                              value={subscriptionForm.startDate}
                              onChange={(e) => setSubscriptionForm(prev => ({ ...prev, startDate: e.target.value }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                            />
                          </div>

                          {/* Auto Renewal */}
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id="autoRenewal"
                              checked={subscriptionForm.autoRenewal}
                              onChange={(e) => setSubscriptionForm(prev => ({ ...prev, autoRenewal: e.target.checked }))}
                              className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 text-purple-500"
                            />
                            <label htmlFor="autoRenewal" className="text-sm text-gray-300">
                              Enable auto-renewal
                            </label>
                          </div>

                          {/* Grace Period */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Grace Period (days)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="30"
                              value={subscriptionForm.gracePeriodDays}
                              onChange={(e) => setSubscriptionForm(prev => ({ ...prev, gracePeriodDays: parseInt(e.target.value) || 0 }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                            />
                          </div>

                          {/* Notes */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Notes (optional)
                            </label>
                            <textarea
                              value={subscriptionForm.notes}
                              onChange={(e) => setSubscriptionForm(prev => ({ ...prev, notes: e.target.value }))}
                              rows={3}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 resize-none"
                              placeholder="Add any additional notes..."
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={handleCreateSubscription}
                            disabled={isLoading || !subscriptionForm.planId}
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
                          >
                            {isLoading ? (
                              <>
                                <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2 inline-block"></div>
                                Creating...
                              </>
                            ) : (
                              <>
                                <i className="ri-add-line mr-2"></i>
                                Create Subscription
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Status Change Mode */}
                  {mode === 'status' && currentSubscription && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Change Subscription Status</h3>

                        <div className="space-y-4">
                          {/* Current Status */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Current Status
                            </label>
                            <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border ${getStatusColor(currentSubscription.status)}`}>
                              <i className={getStatusIcon(currentSubscription.status)}></i>
                              {currentSubscription.status}
                            </div>
                          </div>

                          {/* New Status */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              New Status *
                            </label>
                            <select
                              value={statusForm.status}
                              onChange={(e) => setStatusForm(prev => ({ ...prev, status: e.target.value as any }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                            >
                              <option value="ACTIVE">Active</option>
                              <option value="INACTIVE">Inactive / Suspended</option>
                              <option value="PAUSED">Paused</option>
                              <option value="CANCELLED">Cancelled</option>
                              <option value="EXPIRED">Expired</option>
                            </select>
                          </div>

                          {/* Reason */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Reason *
                            </label>
                            <textarea
                              value={statusForm.reason}
                              onChange={(e) => setStatusForm(prev => ({ ...prev, reason: e.target.value }))}
                              rows={3}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 resize-none"
                              placeholder="Provide a reason for this status change..."
                            />
                          </div>

                          {/* Additional fields for specific statuses */}
                          {statusForm.status === 'INACTIVE' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                Suspension/Inactivity Details
                              </label>
                              <textarea
                                value={statusForm.suspensionReason}
                                onChange={(e) => setStatusForm(prev => ({ ...prev, suspensionReason: e.target.value }))}
                                rows={2}
                                className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 resize-none"
                                placeholder="Additional details for suspension or inactivity..."
                              />
                            </div>
                          )}

                          {statusForm.status === 'CANCELLED' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                Cancellation Details
                              </label>
                              <textarea
                                value={statusForm.cancellationReason}
                                onChange={(e) => setStatusForm(prev => ({ ...prev, cancellationReason: e.target.value }))}
                                rows={2}
                                className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 resize-none"
                                placeholder="Additional cancellation details..."
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={handleUpdateStatus}
                            disabled={isLoading || !statusForm.reason}
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
                          >
                            {isLoading ? (
                              <>
                                <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2 inline-block"></div>
                                Updating...
                              </>
                            ) : (
                              <>
                                <i className="ri-settings-line mr-2"></i>
                                Update Status
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Extend Mode */}
                  {mode === 'extend' && currentSubscription && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Extend Subscription</h3>

                        <div className="space-y-4">
                          {/* Current Expiry */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Current Expiry Date
                            </label>
                            <div className="text-white font-medium">{formatDate(currentSubscription.currentPeriodEnd)}</div>
                          </div>

                          {/* Extension Days */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Extension Days *
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="365"
                              value={extensionForm.extensionDays}
                              onChange={(e) => setExtensionForm(prev => ({ ...prev, extensionDays: parseInt(e.target.value) || 0 }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                            />
                          </div>

                          {/* New Expiry Preview */}
                          {extensionForm.extensionDays > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                New Expiry Date
                              </label>
                              <div className="text-green-400 font-medium">
                                {(() => {
                                  if (!currentSubscription.currentPeriodEnd) return 'N/A';
                                  const newDate = new Date(currentSubscription.currentPeriodEnd);
                                  newDate.setDate(newDate.getDate() + extensionForm.extensionDays);
                                  return formatDate(newDate);
                                })()}
                              </div>
                            </div>
                          )}

                          {/* Reason */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Reason *
                            </label>
                            <textarea
                              value={extensionForm.reason}
                              onChange={(e) => setExtensionForm(prev => ({ ...prev, reason: e.target.value }))}
                              rows={3}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 resize-none"
                              placeholder="Provide a reason for extending the subscription..."
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={handleExtendSubscription}
                            disabled={isLoading || !extensionForm.reason || extensionForm.extensionDays <= 0}
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
                          >
                            {isLoading ? (
                              <>
                                <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2 inline-block"></div>
                                Extending...
                              </>
                            ) : (
                              <>
                                <i className="ri-time-line mr-2"></i>
                                Extend Subscription
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* History Mode */}
                  {mode === 'history' && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Subscription History</h3>

                        {historyLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="animate-spin w-6 h-6 border-2 border-gray-600 border-t-purple-400 rounded-full"></div>
                            <span className="ml-3 text-gray-400">Loading history...</span>
                          </div>
                        ) : subscriptionHistory?.data ? (
                          <div className="space-y-4">
                            {/* Subscription Details */}
                            <div className="bg-gray-900/50 rounded-lg p-4">
                              <h4 className="font-medium text-white mb-3">Subscription Details</h4>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-400">Plan:</span>
                                  <span className="text-white ml-2">{subscriptionHistory.data.plan.name}</span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Created:</span>
                                  <span className="text-white ml-2">{formatDateTime(subscriptionHistory.data.createdAt)}</span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Status:</span>
                                  <span className={`ml-2 px-2 py-1 rounded text-xs ${getStatusColor(subscriptionHistory.data.status)}`}>
                                    {subscriptionHistory.data.status}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Last Updated:</span>
                                  <span className="text-white ml-2">{formatDateTime(subscriptionHistory.data.updatedAt)}</span>
                                </div>
                              </div>
                            </div>

                            {/* Payment History */}
                            {subscriptionHistory.data.payments && subscriptionHistory.data.payments.length > 0 && (
                              <div className="bg-gray-900/50 rounded-lg p-4">
                                <h4 className="font-medium text-white mb-3">Payment History</h4>
                                <div className="space-y-3">
                                  {subscriptionHistory.data.payments.map((payment) => (
                                    <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                                      <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                                          <i className="ri-money-dollar-circle-line text-green-400"></i>
                                        </div>
                                        <div>
                                          <div className="text-white font-medium">₹{(payment.finalAmount || payment.amount).toLocaleString()}</div>
                                          <div className="text-gray-400 text-sm">{formatDateTime(payment.createdAt)}</div>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-green-400 text-sm font-medium">{payment.status}</div>
                                        <div className="text-gray-400 text-xs">{payment.paymentType}</div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                              <i className="ri-history-line text-2xl text-gray-600"></i>
                            </div>
                            <p className="text-gray-400">No history available</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* Payment Collection Mode */}
                  {mode === 'payment' && currentSubscription && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Collect Payment</h3>

                        {/* Subscription Summary */}
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-6">
                          <div className="flex items-center gap-3 mb-3">
                            <i className="ri-information-line text-blue-400 text-xl"></i>
                            <h4 className="text-blue-400 font-medium">Subscription Details</h4>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-400">Plan:</span>
                              <span className="text-white ml-2 font-medium">{currentSubscription.plan.name}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Status:</span>
                              <span className="text-yellow-400 ml-2 font-medium">{currentSubscription.status}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Plan Price:</span>
                              <span className="text-white ml-2 font-medium">₹{currentSubscription.plan.price.toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Outstanding:</span>
                              <span className="text-red-400 ml-2 font-medium">₹{calculateFinancials(currentSubscription).outstandingAmount.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {/* Payment Amount */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Payment Amount *
                            </label>
                            <input
                              type="number"
                              value={paymentForm.amount}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                              placeholder="Enter amount"
                              min="0"
                              step="0.01"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                              Outstanding: ₹{calculateFinancials(currentSubscription).outstandingAmount.toLocaleString()}
                            </p>
                          </div>

                          {/* Payment Type */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Payment Method *
                            </label>
                            <select
                              value={paymentForm.paymentType}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentType: e.target.value as any }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                            >
                              <option value="CASH">Cash</option>
                              <option value="UPI">UPI</option>
                              <option value="CARD">Card</option>
                              <option value="BANK_TRANSFER">Bank Transfer</option>
                              <option value="CHEQUE">Cheque</option>
                              <option value="ONLINE">Online</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>

                          {/* Discount Section */}
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <label className="text-sm font-medium text-gray-300">
                                Apply Discount (Optional)
                              </label>
                              {paymentForm.discount && (
                                <button
                                  onClick={() => setPaymentForm(prev => ({ ...prev, discount: undefined }))}
                                  className="text-xs text-red-400 hover:text-red-300"
                                >
                                  Remove
                                </button>
                              )}
                            </div>

                            {!paymentForm.discount ? (
                              <button
                                onClick={() => setPaymentForm(prev => ({
                                  ...prev,
                                  discount: { type: 'PERCENTAGE', value: 0, reason: '' }
                                }))}
                                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-400 hover:text-white hover:border-gray-600 transition-all duration-200"
                              >
                                <i className="ri-discount-percent-line mr-2"></i>
                                Add Discount
                              </button>
                            ) : (
                              <div className="space-y-3 p-4 bg-gray-900/50 border border-gray-700 rounded-lg">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Type</label>
                                    <select
                                      value={paymentForm.discount.type}
                                      onChange={(e) => setPaymentForm(prev => ({
                                        ...prev,
                                        discount: { ...prev.discount!, type: e.target.value as any }
                                      }))}
                                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                                    >
                                      <option value="PERCENTAGE">Percentage</option>
                                      <option value="FIXED_AMOUNT">Fixed Amount</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Value</label>
                                    <input
                                      type="number"
                                      value={paymentForm.discount.value}
                                      onChange={(e) => setPaymentForm(prev => ({
                                        ...prev,
                                        discount: { ...prev.discount!, value: parseFloat(e.target.value) || 0 }
                                      }))}
                                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                                      placeholder={paymentForm.discount.type === 'PERCENTAGE' ? '0-100' : 'Amount'}
                                      min="0"
                                      max={paymentForm.discount.type === 'PERCENTAGE' ? 100 : undefined}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-xs text-gray-400 mb-1">Reason</label>
                                  <input
                                    type="text"
                                    value={paymentForm.discount.reason || ''}
                                    onChange={(e) => setPaymentForm(prev => ({
                                      ...prev,
                                      discount: { ...prev.discount!, reason: e.target.value }
                                    }))}
                                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                                    placeholder="Reason for discount"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Payment Calculation Preview */}
                          {paymentForm.amount > 0 && (
                            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <h4 className="text-blue-400 font-medium mb-3 text-sm">💰 Payment Calculation</h4>
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-400">Payment Amount:</span>
                                  <span className="text-white font-medium">₹{paymentForm.amount.toLocaleString()}</span>
                                </div>
                                {paymentForm.discount && paymentForm.discount.value > 0 && (
                                  <>
                                    <div className="flex justify-between text-yellow-400">
                                      <span>Discount ({paymentForm.discount.type === 'PERCENTAGE' ? `${paymentForm.discount.value}%` : 'Fixed'}):</span>
                                      <span>
                                        -₹{(paymentForm.discount.type === 'PERCENTAGE'
                                          ? (paymentForm.amount * paymentForm.discount.value / 100)
                                          : paymentForm.discount.value
                                        ).toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="border-t border-gray-600 pt-2 flex justify-between">
                                      <span className="text-gray-400">Final Amount to Collect:</span>
                                      <span className="text-green-400 font-bold text-lg">
                                        ₹{(paymentForm.discount.type === 'PERCENTAGE'
                                          ? paymentForm.amount - (paymentForm.amount * paymentForm.discount.value / 100)
                                          : paymentForm.amount - paymentForm.discount.value
                                        ).toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="border-t border-gray-600 pt-2 flex justify-between">
                                      <span className="text-gray-400">Outstanding After Payment:</span>
                                      <span className="text-white font-medium">
                                        ₹{(() => {
                                          const finalAmount = paymentForm.discount.type === 'PERCENTAGE'
                                            ? paymentForm.amount - (paymentForm.amount * paymentForm.discount.value / 100)
                                            : paymentForm.amount - paymentForm.discount.value;
                                          const discountAmount = paymentForm.discount.type === 'PERCENTAGE'
                                            ? (paymentForm.amount * paymentForm.discount.value / 100)
                                            : paymentForm.discount.value;
                                          // Outstanding = Current Outstanding - Final Amount - Discount Amount
                                          return Math.max(0, calculateFinancials(currentSubscription).outstandingAmount - finalAmount - discountAmount).toLocaleString();
                                        })()}
                                      </span>
                                    </div>
                                  </>
                                )}
                                {(!paymentForm.discount || paymentForm.discount.value === 0) && (
                                  <>
                                    <div className="border-t border-gray-600 pt-2 flex justify-between">
                                      <span className="text-gray-400">Final Amount to Collect:</span>
                                      <span className="text-green-400 font-bold text-lg">₹{paymentForm.amount.toLocaleString()}</span>
                                    </div>
                                    <div className="border-t border-gray-600 pt-2 flex justify-between">
                                      <span className="text-gray-400">Outstanding After Payment:</span>
                                      <span className="text-white font-medium">
                                        ₹{Math.max(0, calculateFinancials(currentSubscription).outstandingAmount - paymentForm.amount).toLocaleString()}
                                      </span>
                                    </div>
                                  </>
                                )}
                              </div>
                              <div className="mt-3 p-2 bg-blue-900/20 rounded text-xs text-blue-300">
                                💡 The "Final Amount to Collect" is what the member actually pays. This amount will be recorded as payment toward the subscription.
                              </div>
                            </div>
                          )}

                          {/* Notes */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Notes (Optional)
                            </label>
                            <textarea
                              value={paymentForm.notes || ''}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                              rows={3}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 resize-none"
                              placeholder="Add any notes about this payment..."
                            />
                          </div>

                          {/* Receipt Number */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Receipt Number (Optional)
                            </label>
                            <input
                              type="text"
                              value={paymentForm.receiptNumber || ''}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, receiptNumber: e.target.value }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                              placeholder="Auto-generated if left empty"
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={async () => {
                              if (paymentForm.amount <= 0) {
                                toast.error('Please enter a valid payment amount');
                                return;
                              }

                              setIsLoading(true);
                              try {
                                await recordPaymentMutation.mutateAsync({
                                  gymId,
                                  memberProfileId: memberId!,
                                  subscriptionId: currentSubscription.id,
                                  amount: paymentForm.amount,
                                  paymentType: paymentForm.paymentType,
                                  discount: paymentForm.discount,
                                  notes: paymentForm.notes,
                                  receiptNumber: paymentForm.receiptNumber
                                });
                              } finally {
                                setIsLoading(false);
                              }
                            }}
                            disabled={isLoading || paymentForm.amount <= 0}
                            className="flex-1 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <i className="ri-check-line mr-2"></i>
                            {isLoading ? 'Recording...' : 'Record Payment'}
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            disabled={isLoading}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Edit Outstanding Mode - DEPRECATED: Outstanding amounts are now calculated dynamically */}
                  {mode === 'editOutstanding' && currentSubscription && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 mb-6">
                          <div className="flex items-start gap-3">
                            <i className="ri-information-line text-yellow-400 text-xl"></i>
                            <div>
                              <h4 className="text-yellow-400 font-medium mb-1">Feature Deprecated</h4>
                              <p className="text-gray-300 text-sm">
                                Outstanding amounts are now calculated automatically from payments.
                                To adjust the outstanding amount, please record a payment or refund instead.
                              </p>
                            </div>
                          </div>
                        </div>

                        <h3 className="text-lg font-bold text-white mb-6">Financial Summary</h3>

                        <div className="space-y-4">
                          {/* Current Outstanding */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Current Outstanding Amount (Calculated)
                            </label>
                            <div className="text-red-400 font-medium text-lg">
                              ₹{calculateFinancials(currentSubscription).outstandingAmount.toLocaleString()}
                            </div>
                          </div>

                          {/* Financial Breakdown */}
                          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <h4 className="text-blue-400 font-medium mb-2">Financial Breakdown</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Plan Price:</span>
                                <span className="text-white">₹{currentSubscription.plan.price.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Total Paid:</span>
                                <span className="text-green-400">₹{calculateFinancials(currentSubscription).totalPaid.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Outstanding:</span>
                                <span className="text-red-400">₹{calculateFinancials(currentSubscription).outstandingAmount.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Total Discounts:</span>
                                <span className="text-yellow-400">₹{calculateFinancials(currentSubscription).totalDiscounts.toLocaleString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                          {/* Update Outstanding button removed - outstanding amounts are calculated dynamically */}
                          <button
                            disabled={true}
                            className="flex-1 px-6 py-3 bg-gray-600 text-gray-400 rounded-lg cursor-not-allowed"
                            title="This feature has been removed - outstanding amounts are now calculated dynamically"
                          >
                            <i className="ri-save-line mr-2"></i>
                            Update Outstanding (Disabled)
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Renew Subscription Mode */}
                  {mode === 'renew' && currentSubscription && currentSubscription.status === 'EXPIRED' && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="bg-gray-800/30 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Renew Subscription</h3>

                        <div className="space-y-4">
                          {/* Previous Plan Info */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Previous Plan (Expired)
                            </label>
                            <div className="p-3 bg-gray-900/50 border border-gray-700 rounded-lg">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-white font-medium">{currentSubscription.plan.name}</div>
                                  <div className="text-gray-400 text-sm">₹{currentSubscription.plan.price.toLocaleString()} for {currentSubscription.plan.durationDays} days</div>
                                </div>
                                <div className="text-right">
                                  <div className={`px-2 py-1 rounded-full text-xs border ${getStatusColor('EXPIRED')}`}>
                                    <i className={`${getStatusIcon('EXPIRED')} mr-1`}></i>
                                    EXPIRED
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* New Plan Selection */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Select Plan for Renewal *
                            </label>
                            <select
                              value={renewForm.newPlanId}
                              onChange={(e) => setRenewForm(prev => ({ ...prev, newPlanId: e.target.value }))}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                            >
                              <option value="">Choose a plan...</option>
                              {plansData?.plans?.map((plan: any) => (
                                <option key={plan.id} value={plan.id}>
                                  {plan.name} - ₹{plan.price.toLocaleString()} ({plan.durationDays} days)
                                </option>
                              ))}
                            </select>
                            <p className="text-xs text-gray-400 mt-1">You can renew with the same plan or choose a different one</p>
                          </div>

                          {/* Renewal Preview */}
                          {renewForm.newPlanId && (
                            (() => {
                              const selectedPlan = plansData?.plans?.find((plan: any) => plan.id === renewForm.newPlanId);
                              if (!selectedPlan) return null;

                              const isSamePlan = selectedPlan.id === currentSubscription.planId;

                              return (
                                <div className="p-4 border rounded-lg bg-blue-500/10 border-blue-500/20">
                                  <h4 className="font-medium mb-3 text-blue-400">
                                    🔄 Renewal Preview
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                      <span className="text-gray-400">Plan:</span>
                                      <span className="text-white font-medium">{selectedPlan.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-400">Duration:</span>
                                      <span className="text-white">{selectedPlan.durationDays} days</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-400">Amount to Pay:</span>
                                      <span className="text-blue-400 font-medium text-lg">₹{selectedPlan.price.toLocaleString()}</span>
                                    </div>
                                    <div className="border-t border-gray-600 pt-2 mt-2">
                                      <div className="flex justify-between items-center">
                                        <span className="text-gray-400">Status After Renewal:</span>
                                        <div className="text-right">
                                          <div className="text-green-400 text-sm font-medium">ACTIVE</div>
                                          <div className="text-xs text-gray-400">Outstanding tracked separately</div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="mt-3 p-2 bg-blue-900/20 rounded text-xs text-blue-300">
                                    💡 Tip: {isSamePlan ? 'Renewing with the same plan.' : 'Switching to a different plan.'} Subscription will be ACTIVE immediately. Outstanding amount of ₹{selectedPlan.price.toLocaleString()} will be tracked until payment is collected.
                                  </div>
                                </div>
                              );
                            })()
                          )}

                          {/* Reason */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Reason for Renewal (Optional)
                            </label>
                            <textarea
                              value={renewForm.reason}
                              onChange={(e) => setRenewForm(prev => ({ ...prev, reason: e.target.value }))}
                              rows={3}
                              className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 resize-none"
                              placeholder="Optional: Provide a reason for the renewal..."
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={async () => {
                              if (!renewForm.newPlanId) {
                                toast.error('Please select a plan');
                                return;
                              }

                              setIsLoading(true);
                              try {
                                // Create new subscription for renewal
                                const result = await createSubscriptionMutation.mutateAsync({
                                  gymId,
                                  memberProfileId: memberId!,
                                  planId: renewForm.newPlanId,
                                  startDate: new Date(),
                                  autoRenewal: false,
                                  gracePeriodDays: 0
                                });

                                // Manually refetch to update UI immediately
                                await refetchSubscriptions();

                                // Call parent onSuccess to refresh member list
                                onSuccess();

                                toast.success('Subscription renewed! Now collect payment.');

                                // Set the newly created subscription as selected and switch to payment mode
                                if (result?.data?.id) {
                                  setSelectedSubscriptionId(result.data.id);
                                  // Pre-fill payment amount with plan price
                                  setPaymentForm(prev => ({
                                    ...prev,
                                    amount: result.data.plan.price
                                  }));
                                  // Switch to payment mode to collect payment immediately
                                  setMode('payment');
                                } else {
                                  setMode('view');
                                }
                              } catch (error: any) {
                                toast.error(error.message || 'Failed to renew subscription');
                              } finally {
                                setIsLoading(false);
                              }
                            }}
                            disabled={!renewForm.newPlanId || isLoading}
                            className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <i className="ri-refresh-line mr-2"></i>
                            {isLoading ? 'Renewing...' : 'Renew Subscription'}
                          </button>
                          <button
                            onClick={() => setMode('view')}
                            disabled={isLoading}
                            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence >
  );
}
