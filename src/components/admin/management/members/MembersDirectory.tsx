'use client';

import InviteMemberModal from '@/components/admin/dashboard/modals/InviteMemberModal';
import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { BulkMessageModal } from '../../whatsapp';
import DeleteMemberModal from './DeleteMemberModal';
import EditMemberModal from './EditMemberModal';
import MemberCard from './MemberCard';
import {
  MemberCardSkeleton,
  MemberErrorBoundary,
  MemberTableRowSkeleton,
  useFinancialDataErrorHandler
} from './MemberErrorBoundary';
import MemberTableRow from './MemberTableRow';
import PaymentRecordingModal from './PaymentRecordingModal';
import ResumeMembershipModal from './ResumeMembershipModal';
import SubscriptionManagementModal from './SubscriptionManagementModal';
import PauseMembershipModal from './PauseMembershipModal';

interface Member {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  joinDate?: string | Date;
  plan?: {
    id: string;
    name: string;
    price: number;
    duration: string;
  };
  subscription?: {
    id?: string;
    status: string;
    currentPeriodEnd?: string | Date;
    nextBilling?: string | Date;
  };
  lastCheckIn?: string | Date;
  classesThisWeek?: number;
  totalVisits?: number;
  hasMeasurements?: boolean;
  hasDietPlan?: boolean;
  hasRoutine?: boolean;
  tags?: string[];

  // New financial fields
  outstandingAmount: number;
  totalPaid: number;
  originalPlanPrice: number;
  discountAmount?: number;
  discountType?: 'PERCENTAGE' | 'FIXED';
  hasDiscount: boolean;

  // New invite fields
  inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
  inviteDate?: string | Date;
  inviteAcceptedDate?: string | Date;
  inviteId?: string; // For pending invites

  // Updated payment info
  paymentHistory?: PaymentSummary[];
  lastPaymentDate?: string | Date;
  nextBillingDate?: string | Date;
}

interface PaymentSummary {
  id: string;
  amount: number;
  date: string | Date;
  status: string;
  method?: string;
}

interface MembersDirectoryProps {
  filters: any;
  onMemberSelect: (memberId: string) => void;
  selectedMemberId: string | null;
  onClearFilters?: () => void;
  onSubscriptionManage?: (memberId: string) => void;
  onPaymentRecord?: (memberId: string) => void;
  onBiometricEnroll?: (memberId: string) => void;
}

// Helper function to generate member tags based on data
function generateMemberTags(apiMember: any): string[] {
  const tags: string[] = [];

  try {
    // New member (joined within last 30 days)
    if (apiMember.joinDate) {
      const joinDate = new Date(apiMember.joinDate);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      if (joinDate > thirtyDaysAgo) {
        tags.push('new');
      }
    }

    // High engagement (more than 12 visits per month)
    if ((apiMember.monthlyVisits || 0) > 12) {
      tags.push('high-engagement');
    }

    // At risk (subscription expires within 14 days)
    if (apiMember.renewalDate) {
      const renewalDate = new Date(apiMember.renewalDate);
      const fourteenDaysFromNow = new Date();
      fourteenDaysFromNow.setDate(fourteenDaysFromNow.getDate() + 14);
      if (renewalDate < fourteenDaysFromNow && apiMember.status === 'active') {
        tags.push('at-risk');
      }
    }

    // VIP (premium plan)
    if (apiMember.plan && apiMember.plan.price > 5000) {
      tags.push('vip');
    }
  } catch (error) {
    // Silently handle any errors in tag generation
  }

  return tags;
}

export default function MembersDirectory({
  filters,
  onMemberSelect,
  selectedMemberId,
  onClearFilters,
  onSubscriptionManage,
  onPaymentRecord,
  onBiometricEnroll
}: MembersDirectoryProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [selectedMemberForSubscription, setSelectedMemberForSubscription] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedMemberForPayment, setSelectedMemberForPayment] = useState<string | null>(null);
  const [showBulkMessageModal, setShowBulkMessageModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedMemberForEdit, setSelectedMemberForEdit] = useState<Member | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMemberForDelete, setSelectedMemberForDelete] = useState<Member | null>(null);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [selectedMemberForPause, setSelectedMemberForPause] = useState<{ subscriptionId: string; memberName: string; pausedAt?: Date } | null>(null);
  const [dataProcessingError, setDataProcessingError] = useState<string | null>(null);
  const params = useParams();
  const gymId = params?.gymId as string;

  // Error handling hooks
  const { handleFinancialError } = useFinancialDataErrorHandler();

  // Query pending invites to get inviteIds
  const { data: pendingInvitesData } = api.gym.memberInvites.getInvites.useQuery(
    {
      gymId,
      status: 'PENDING',
    },
    {
      enabled: !!gymId,
      refetchOnWindowFocus: false,
    }
  );

  // Resend invite mutation
  const resendInviteMutation = api.gym.memberInvites.resendInvite.useMutation({
    onSuccess: () => {
      toast.success("Invitation resent successfully!");
      refetchMembers();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to resend invitation");
    },
  });

  // Check WhatsApp connection status
  const { data: whatsappStatus } = api.admin.whatsapp.isReady.useQuery(
    { gymId },
    { enabled: !!gymId }
  );

  const isWhatsAppReady = whatsappStatus?.success && whatsappStatus.data.isReady;

  // Fetch members data from API
  const { data: membersData, isLoading, error, refetch: refetchMembers } = api.gym.members.getMembers.useQuery(
    {
      gymId,
      search: filters.search,
      status: filters.status ? [filters.status] : undefined,
      planIds: filters.plan ? [filters.plan] : undefined,
      sortBy: sortBy as any,
      sortOrder,
      limit: 100,
      offset: 0,
    },
    {
      enabled: !!gymId,
      // Refresh data on mount to ensure latest data
      refetchOnMount: true,
      refetchOnWindowFocus: false,
    }
  );

  // Transform API data to match Member interface
  const allMembers: Member[] = useMemo(() => {
    if (!membersData?.data?.members) return [];

    try {
      return membersData.data.members.map((apiMember: any) => {
        try {
          // Use financial information directly from API (already calculated correctly)
          const planPrice = typeof apiMember.plan?.price === 'number' ? apiMember.plan.price : 0;
          const totalPaid = typeof apiMember.totalPaid === 'number' ? apiMember.totalPaid : 0;
          const outstandingAmount = typeof apiMember.outstandingAmount === 'number' ? apiMember.outstandingAmount : 0;

          // Extract discount information from API data (already calculated correctly)
          const discountAmount = typeof apiMember.discountAmount === 'number' ? apiMember.discountAmount : 0;
          const hasDiscount = typeof apiMember.hasDiscount === 'boolean' ? apiMember.hasDiscount : discountAmount > 0;
          const originalPlanPrice = typeof apiMember.originalPlanPrice === 'number' ? apiMember.originalPlanPrice : planPrice;

          // Determine invite status with error handling
          let inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried' = 'direct';
          let inviteDate: string | Date | undefined;
          let inviteAcceptedDate: string | Date | undefined;

          try {
            // Use the invite status directly from the API member object and convert to lowercase
            const rawInviteStatus = apiMember.inviteStatus;
            if (rawInviteStatus) {
              // Convert database enum values to lowercase for frontend
              switch (rawInviteStatus.toUpperCase()) {
                case 'PENDING':
                  inviteStatus = 'pending';
                  break;
                case 'ACCEPTED':
                  inviteStatus = 'accepted';
                  break;
                case 'DECLINED':
                case 'EXPIRED':
                  inviteStatus = 'expired';
                  break;
                case 'QUERIED':
                  inviteStatus = 'queried';
                  break;
                default:
                  inviteStatus = 'direct';
              }
            } else {
              inviteStatus = 'direct';
            }
            inviteDate = apiMember.inviteDate;
            inviteAcceptedDate = apiMember.inviteAcceptedDate;
          } catch (inviteError) {
            handleFinancialError(inviteError, 'invite status processing');
            inviteStatus = 'direct';
          }

          // Transform payment history with error handling
          let paymentHistory: PaymentSummary[] = [];
          try {
            paymentHistory = (apiMember.payments || []).map((payment: any) => ({
              id: payment.id || 'unknown',
              amount: typeof payment.amount === 'number' ? payment.amount : 0,
              date: payment.createdAt || new Date(),
              status: payment.status || 'unknown',
              method: payment.paymentMethod || undefined,
            }));
          } catch (paymentError) {
            handleFinancialError(paymentError, 'payment history processing');
            paymentHistory = [];
          }

          return {
            id: apiMember.id || 'unknown',
            name: apiMember.user?.name || 'Unknown',
            email: apiMember.user?.email || '',
            phone: apiMember.user?.phone || undefined,
            avatar: apiMember.user?.imageUrl || apiMember.avatar || undefined,
            joinDate: apiMember.joinDate,
            plan: apiMember.plan ? {
              id: apiMember.plan.id,
              name: apiMember.plan.name || 'Unknown Plan',
              price: planPrice,
              duration: '30 days', // Default duration since durationDays not available
            } : undefined,
            subscription: apiMember.subscription ? {
              id: apiMember.subscription.id,
              status: (apiMember.subscription.status || 'expired').toLowerCase(),
              currentPeriodEnd: apiMember.subscription.endDate,
              nextBilling: apiMember.subscription.endDate,
            } : {
              status: (apiMember.status || 'expired').toLowerCase(),
              currentPeriodEnd: apiMember.renewalDate,
              nextBilling: apiMember.renewalDate,
            },
            lastCheckIn: apiMember.lastCheckIn,
            classesThisWeek: Math.floor((apiMember.monthlyVisits || 0) / 4),
            totalVisits: apiMember.totalVisits || 0,
            hasMeasurements: false, // TODO: Add measurements data
            hasDietPlan: false, // TODO: Add diet plan data
            hasRoutine: false, // TODO: Add routine data
            tags: generateMemberTags(apiMember),

            // New financial fields
            outstandingAmount,
            totalPaid,
            originalPlanPrice,
            discountAmount: hasDiscount ? discountAmount : undefined,
            discountType: apiMember.discountType as 'PERCENTAGE' | 'FIXED' | undefined,
            hasDiscount,

            // New invite fields
            inviteStatus,
            inviteDate,
            inviteAcceptedDate,
            inviteId: apiMember.inviteId, // Add inviteId for pending invites

            // Updated payment info
            paymentHistory,
            lastPaymentDate: paymentHistory[0]?.date,
            nextBillingDate: apiMember.subscription?.endDate || apiMember.renewalDate,
          };
        } catch (memberError) {
          handleFinancialError(memberError, `member processing for ${apiMember.id}`);
          // Return a minimal member object to prevent complete failure
          return {
            id: apiMember.id || 'unknown',
            name: apiMember.user?.name || 'Unknown',
            email: apiMember.user?.email || '',
            phone: apiMember.user?.phone || undefined,
            avatar: apiMember.user?.imageUrl || apiMember.avatar || undefined,
            joinDate: apiMember.joinDate,
            plan: undefined,
            subscription: { status: 'expired' },
            lastCheckIn: apiMember.lastCheckIn,
            classesThisWeek: 0,
            totalVisits: 0,
            hasMeasurements: false,
            hasDietPlan: false,
            hasRoutine: false,
            tags: [],
            outstandingAmount: 0,
            totalPaid: 0,
            originalPlanPrice: 0,
            hasDiscount: false,
            inviteStatus: 'direct' as const,
            inviteId: undefined,
            paymentHistory: [],
          };
        }
      });
    } catch (error) {
      handleFinancialError(error, 'members data transformation');
      setDataProcessingError('Failed to process member data. Some information may be incomplete.');
      return [];
    }
  }, [membersData, handleFinancialError]);

  // Filter and sort members (additional client-side filtering)
  const filteredMembers = useMemo(() => {
    const result = allMembers.filter(member => {
      // Additional client-side filters that aren't handled by the API

      // Subscription status filter
      if (filters.subscriptionStatus && member.subscription?.status !== filters.subscriptionStatus) {
        return false;
      }

      // Payment status filter
      if (filters.paymentStatus) {
        const nextBilling = member.subscription?.nextBilling ? new Date(member.subscription.nextBilling) : null;
        const now = new Date();

        if (nextBilling) {
          const daysUntilBilling = Math.ceil((nextBilling.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          switch (filters.paymentStatus) {
            case 'overdue':
              if (daysUntilBilling >= 0) return false;
              break;
            case 'due-soon':
              if (daysUntilBilling < 0 || daysUntilBilling > 7) return false;
              break;
            case 'current':
              if (daysUntilBilling <= 7) return false;
              break;
          }
        } else if (filters.paymentStatus !== 'no-billing') {
          return false;
        }
      }

      // Segment filter
      if (filters.segment && member.tags && !member.tags.includes(filters.segment)) {
        return false;
      }

      // Date range filter
      if (filters.joinDateRange?.start || filters.joinDateRange?.end) {
        const joinDate = member.joinDate ? new Date(member.joinDate) : null;
        if (joinDate) {
          if (filters.joinDateRange.start && joinDate < new Date(filters.joinDateRange.start)) return false;
          if (filters.joinDateRange.end && joinDate > new Date(filters.joinDateRange.end)) return false;
        }
      }

      // Last check-in filter
      if (filters.lastCheckIn) {
        const lastCheckIn = member.lastCheckIn ? new Date(member.lastCheckIn) : null;
        const now = new Date();

        switch (filters.lastCheckIn) {
          case 'today':
            if (!lastCheckIn || lastCheckIn.toDateString() !== now.toDateString()) return false;
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            if (!lastCheckIn || lastCheckIn < weekAgo) return false;
            break;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            if (!lastCheckIn || lastCheckIn < monthAgo) return false;
            break;
          case 'never':
            if (lastCheckIn) return false;
            break;
        }
      }

      // Outstanding amount filter
      if (filters.outstandingAmount) {
        const outstandingAmount = member.outstandingAmount || 0;

        switch (filters.outstandingAmount) {
          case 'has_outstanding':
            if (outstandingAmount <= 0) return false;
            break;
          case 'no_outstanding':
            if (outstandingAmount > 0) return false;
            break;
          case 'high_amount':
            if (outstandingAmount <= 5000) return false;
            break;
        }
      }

      // Invite status filter
      if (filters.inviteStatus) {
        const inviteStatus = member.inviteStatus || 'direct';

        if (inviteStatus !== filters.inviteStatus) {
          return false;
        }
      }

      return true;
    });

    return result;
  }, [allMembers, filters]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const handleSelectMember = (memberId: string) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSelectAll = () => {
    if (selectedMembers.length === filteredMembers.length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(filteredMembers.map(m => m.id));
    }
  };

  const clearAllFilters = () => {
    if (onClearFilters) {
      onClearFilters();
    }
  };

  const handleInviteSuccess = () => {
    // Refresh members data after successful invite
    // The modal will handle closing itself
  };

  const handleSubscriptionManage = (memberId: string) => {
    setSelectedMemberForSubscription(memberId);
    setShowSubscriptionModal(true);
  };

  const handleSubscriptionSuccess = () => {
    // Refresh members data after subscription changes
    refetchMembers();
  };

  const handleCloseSubscriptionModal = () => {
    setShowSubscriptionModal(false);
    setSelectedMemberForSubscription(null);
  };

  const handlePaymentRecord = (memberId: string) => {
    setSelectedMemberForPayment(memberId);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    // Refresh members data after payment recording
    refetchMembers();
  };

  const handleClosePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedMemberForPayment(null);
  };

  const handlePauseMembership = (subscriptionId: string, memberName: string) => {
    setSelectedMemberForPause({ subscriptionId, memberName });
    setShowPauseModal(true);
  };

  const handleResumeMembership = (subscriptionId: string, memberName: string, pausedAt?: Date) => {
    setSelectedMemberForPause({ subscriptionId, memberName, pausedAt });
    setShowResumeModal(true);
  };

  const handlePauseResumeSuccess = () => {
    refetchMembers();
  };

  const handleClosePauseModal = () => {
    setShowPauseModal(false);
    setSelectedMemberForPause(null);
  };

  const handleCloseResumeModal = () => {
    setShowResumeModal(false);
    setSelectedMemberForPause(null);
  };

  const handleBulkWhatsAppMessage = () => {
    if (selectedMembers.length > 0 && isWhatsAppReady) {
      setShowBulkMessageModal(true);
    }
  };

  const handleCloseBulkMessageModal = () => {
    setShowBulkMessageModal(false);
  };

  // Event listeners for custom events from MemberTableRow
  useEffect(() => {
    const handleResendInvite = (event: any) => {
      const { memberId } = event.detail;
      const member = allMembers.find(m => m.id === memberId);

      if (member && member.inviteStatus === 'pending') {
        let inviteIdToUse = member.inviteId;

        // If inviteId is missing, try to find it from pending invites by email
        if (!inviteIdToUse && pendingInvitesData?.data) {
          const matchingInvite = pendingInvitesData.data.find(
            (inv: any) => inv.email === member.email
          );
          inviteIdToUse = matchingInvite?.id;
        }

        if (inviteIdToUse) {
          resendInviteMutation.mutate({ inviteId: inviteIdToUse });
        } else {
          toast.error('Invite ID not found. Please refresh the page and try again.');
        }
      } else {
        toast.error('Unable to resend invite. Please try again.');
      }
    };

    const handleSendInviteToQuery = (event: any) => {
      const { memberId } = event.detail;
      const member = allMembers.find(m => m.id === memberId);
      if (member && member.inviteStatus === 'queried') {
        // Open the invite modal - the user will need to select a plan and send the invite
        toast.info('Please select a plan and send the invitation to this member.');
        setShowInviteModal(true);
        // Note: The invite modal doesn't support pre-filling data yet
        // This could be enhanced in the future to pre-fill name, email, and phone
      }
    };

    const handleEditMember = (event: any) => {
      const { memberId } = event.detail;
      const member = allMembers.find(m => m.id === memberId);
      if (member) {
        setSelectedMemberForEdit(member);
        setShowEditModal(true);
      }
    };

    const handleDeleteMember = (event: any) => {
      const { memberId } = event.detail;
      const member = allMembers.find(m => m.id === memberId);
      if (member) {
        setSelectedMemberForDelete(member);
        setShowDeleteModal(true);
      }
    };

    window.addEventListener('resendInvite', handleResendInvite);
    window.addEventListener('sendInviteToQuery', handleSendInviteToQuery);
    window.addEventListener('editMember', handleEditMember);
    window.addEventListener('deleteMember', handleDeleteMember);

    return () => {
      window.removeEventListener('resendInvite', handleResendInvite);
      window.removeEventListener('sendInviteToQuery', handleSendInviteToQuery);
      window.removeEventListener('editMember', handleEditMember);
      window.removeEventListener('deleteMember', handleDeleteMember);
    };
  }, [allMembers, resendInviteMutation, pendingInvitesData]);

  const handleEditSuccess = () => {
    refetchMembers();
    setShowEditModal(false);
    setSelectedMemberForEdit(null);
  };

  const handleDeleteSuccess = () => {
    refetchMembers();
    setShowDeleteModal(false);
    setSelectedMemberForDelete(null);
  };

  // Get selected members data for bulk message modal
  const selectedMembersData = useMemo(() => {
    const result = allMembers
      .filter(member => selectedMembers.includes(member.id))
      .map(member => ({
        id: member.id,
        name: member.name,
        phone: member.phone,
      }));

    return result;
  }, [allMembers, selectedMembers]);

  // Loading state with skeleton
  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        {/* Loading Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="animate-pulse">
            <div className="w-32 h-6 bg-gray-700 rounded mb-2"></div>
            <div className="w-48 h-4 bg-gray-800 rounded"></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-24 h-8 bg-gray-700 rounded animate-pulse"></div>
            <div className="w-32 h-8 bg-gray-700 rounded animate-pulse"></div>
          </div>
        </div>

        {/* Loading Content */}
        <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden">
          {viewMode === 'table' ? (
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800/30 border-b border-gray-700/50">
                  <tr>
                    {['', 'Member', 'Plan', 'Status', 'Outstanding', 'Invite Status', 'Next Billing', 'Last Check-in', 'Classes/Week', 'Actions'].map((header, i) => (
                      <th key={i} className="px-6 py-4 text-left">
                        <div className="w-16 h-4 bg-gray-700 rounded animate-pulse"></div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...Array(5)].map((_, i) => (
                    <MemberTableRowSkeleton key={i} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
              {[...Array(8)].map((_, i) => (
                <MemberCardSkeleton key={i} />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  // Error state
  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        <div className="text-center py-12 bg-gray-900/30 rounded-2xl border border-gray-800/50">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-3xl text-red-400"></i>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Error Loading Members</h3>
          <p className="text-gray-400 mb-6">Failed to load member data. Please try again.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200"
          >
            Retry
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <MemberErrorBoundary>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        {/* Data Processing Error Alert */}
        {dataProcessingError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <i className="ri-alert-line text-yellow-400"></i>
              </div>
              <div>
                <div className="text-yellow-400 font-medium">Data Processing Warning</div>
                <div className="text-gray-400 text-sm">{dataProcessingError}</div>
              </div>
              <button
                onClick={() => setDataProcessingError(null)}
                className="ml-auto p-1 text-gray-400 hover:text-white transition-colors"
              >
                <i className="ri-close-line"></i>
              </button>
            </div>
          </motion.div>
        )}
        {/* Directory Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-white">
              {filteredMembers.length} Members
              {selectedMembers.length > 0 && (
                <span className="ml-2 text-red-400">({selectedMembers.length} selected)</span>
              )}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex bg-gray-800/50 rounded-lg p-1">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-md text-sm transition-all duration-200 whitespace-nowrap ${viewMode === 'table'
                  ? 'bg-red-500 text-white'
                  : 'text-gray-400 hover:text-white'
                  }`}
              >
                <i className="ri-table-line mr-2"></i>
                Table
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1.5 rounded-md text-sm transition-all duration-200 whitespace-nowrap ${viewMode === 'cards'
                  ? 'bg-red-500 text-white'
                  : 'text-gray-400 hover:text-white'
                  }`}
              >
                <i className="ri-grid-line mr-2"></i>
                Cards
              </button>
            </div>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const parts = e.target.value.split('-');
                const field = parts[0];
                const order = parts[1];

                if (field) {
                  setSortBy(field);
                }
                if (order && (order === 'asc' || order === 'desc')) {
                  setSortOrder(order);
                }
              }}
              className="px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
            >
              <option value="name-asc">Name A-Z</option>
              <option value="name-desc">Name Z-A</option>
              <option value="joinDate-desc">Newest First</option>
              <option value="joinDate-asc">Oldest First</option>
              <option value="lastCheckIn-desc">Recent Check-in</option>
              <option value="plan-desc">Highest Plan</option>
              <option value="outstandingAmount-desc">Highest Outstanding</option>
              <option value="outstandingAmount-asc">Lowest Outstanding</option>
              <option value="inviteStatus-asc">Invite Status A-Z</option>
              <option value="inviteStatus-desc">Invite Status Z-A</option>
              <option value="status-asc">Status</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        <AnimatePresence>
          {selectedMembers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-red-500/10 border border-red-500/20 rounded-xl p-4"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <i className="ri-checkbox-multiple-line text-red-400"></i>
                  <span className="text-white font-medium">
                    {selectedMembers.length} member{selectedMembers.length > 1 ? 's' : ''} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleBulkWhatsAppMessage}
                    disabled={!isWhatsAppReady}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-all duration-200 whitespace-nowrap ${isWhatsAppReady
                      ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400'
                      : 'bg-gray-500/20 text-gray-500 cursor-not-allowed'
                      }`}
                    title={isWhatsAppReady ? 'Send WhatsApp Message' : 'WhatsApp not connected'}
                  >
                    <i className="ri-whatsapp-line mr-2"></i>
                    WhatsApp Message
                  </button>
                  <button
                    onClick={() => setSelectedMembers([])}
                    className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
                  >
                    <i className="ri-close-line mr-2"></i>
                    Clear
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content Container */}
        {filteredMembers.length > 0 && (
          <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden">
            <AnimatePresence mode="wait">
              {/* Table View */}
              {viewMode === 'table' && (
                <motion.div
                  key="table"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Desktop Table */}
                  <div className="hidden lg:block">
                    {/* Fixed container to prevent overlap with filters */}
                    <div className="relative">
                      {/* Scrollable table container with proper height constraints */}
                      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-400px)] min-h-[400px]">
                        <table className="w-full">
                          {/* Sticky header */}
                          <thead className="bg-gray-800/80 backdrop-blur-sm border-b border-gray-800/50 sticky top-0 z-10">
                            <tr>
                              <th className="px-4 py-3 text-left">
                                <input
                                  type="checkbox"
                                  checked={selectedMembers.length === filteredMembers.length && filteredMembers.length > 0}
                                  onChange={handleSelectAll}
                                  className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 text-red-500"
                                />
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('name')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Member
                                  {sortBy === 'name' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('plan')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Plan
                                  {sortBy === 'plan' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('status')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Status
                                  {sortBy === 'status' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('outstandingAmount')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Outstanding
                                  {sortBy === 'outstandingAmount' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('inviteStatus')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Invite
                                  {sortBy === 'inviteStatus' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <span className="text-gray-300 font-medium text-xs uppercase tracking-wide">Next Billing</span>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <button
                                  onClick={() => handleSort('lastCheckIn')}
                                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200 font-medium text-xs uppercase tracking-wide"
                                >
                                  Last Check-in
                                  {sortBy === 'lastCheckIn' && (
                                    <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                                  )}
                                </button>
                              </th>
                              <th className="px-4 py-3 text-left">
                                <span className="text-gray-300 font-medium text-xs uppercase tracking-wide">Actions</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredMembers.map((member, index) => (
                              <MemberErrorBoundary
                                key={member.id}
                                fallback={
                                  <tr className="border-b border-gray-800/30">
                                    <td colSpan={9} className="px-6 py-4">
                                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                                        <div className="flex items-center gap-2">
                                          <i className="ri-error-warning-line text-red-400"></i>
                                          <span className="text-red-400 text-sm">Error loading member data</span>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                }
                              >
                                <MemberTableRow
                                  member={member}
                                  isSelected={selectedMembers.includes(member.id)}
                                  selectedMemberId={selectedMemberId}
                                  onSelect={handleSelectMember}
                                  onMemberClick={onMemberSelect}
                                  onSubscriptionManage={handleSubscriptionManage}
                                  onPaymentRecord={handlePaymentRecord}
                                  onBiometricEnroll={onBiometricEnroll}
                                  onPauseMembership={handlePauseMembership}
                                  onResumeMembership={handleResumeMembership}
                                  gymId={gymId}
                                  index={index}
                                />
                              </MemberErrorBoundary>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Cards View */}
              {viewMode === 'cards' && (
                <motion.div
                  key="cards"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="p-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                    {filteredMembers.map((member, index) => (
                      <MemberErrorBoundary
                        key={member.id}
                        fallback={
                          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center">
                                <i className="ri-error-warning-line text-red-400"></i>
                              </div>
                              <div>
                                <div className="text-red-400 font-medium">Error Loading Member</div>
                                <div className="text-gray-400 text-sm">Unable to display member information</div>
                              </div>
                            </div>
                          </div>
                        }
                      >
                        <MemberCard
                          member={member}
                          isSelected={selectedMembers.includes(member.id)}
                          onSelect={handleSelectMember}
                          onMemberClick={onMemberSelect}
                          onSubscriptionManage={handleSubscriptionManage}
                          onPaymentRecord={handlePaymentRecord}
                          onBiometricEnroll={onBiometricEnroll}
                          gymId={gymId}
                          index={index}
                        />
                      </MemberErrorBoundary>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* No Results */}
        {filteredMembers.length === 0 && !isLoading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12 bg-gray-900/30 rounded-2xl border border-gray-800/50"
          >
            <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-user-search-line text-3xl text-gray-600"></i>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Members Found</h3>
            <p className="text-gray-400 mb-6">No members match your current search and filters.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={clearAllFilters}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200"
              >
                Clear Filters
              </button>
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200"
              >
                <i className="ri-user-add-line mr-2"></i>
                Invite First Member
              </button>
            </div>
          </motion.div>
        )}

        {/* Invite Member Modal */}
        <InviteMemberModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onSuccess={handleInviteSuccess}
        />

        {/* Subscription Management Modal */}
        <SubscriptionManagementModal
          isOpen={showSubscriptionModal}
          memberId={selectedMemberForSubscription}
          onClose={handleCloseSubscriptionModal}
          onSuccess={handleSubscriptionSuccess}
        />

        {/* Payment Recording Modal */}
        <PaymentRecordingModal
          isOpen={showPaymentModal}
          memberId={selectedMemberForPayment}
          subscriptionId={
            selectedMemberForPayment
              ? allMembers.find(m => m.id === selectedMemberForPayment)?.subscription?.id
              : null
          }
          onClose={handleClosePaymentModal}
          onSuccess={handlePaymentSuccess}
        />

        {/* Bulk WhatsApp Message Modal */}
        <BulkMessageModal
          isOpen={showBulkMessageModal}
          onClose={handleCloseBulkMessageModal}
          gymId={gymId}
          selectedMembers={selectedMembersData}
        />

        {/* Pause Membership Modal */}
        <PauseMembershipModal
          isOpen={showPauseModal}
          subscriptionId={selectedMemberForPause?.subscriptionId || null}
          memberName={selectedMemberForPause?.memberName || ''}
          onClose={handleClosePauseModal}
          onSuccess={handlePauseResumeSuccess}
        />

        {/* Resume Membership Modal */}
        <ResumeMembershipModal
          isOpen={showResumeModal}
          subscriptionId={selectedMemberForPause?.subscriptionId || null}
          memberName={selectedMemberForPause?.memberName || ''}
          pausedAt={selectedMemberForPause?.pausedAt || null}
          onClose={handleCloseResumeModal}
          onSuccess={handlePauseResumeSuccess}
        />

        {/* Edit Member Modal */}
        {selectedMemberForEdit && (
          <EditMemberModal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            onSuccess={handleEditSuccess}
            member={selectedMemberForEdit}
            gymId={gymId}
          />
        )}

        {/* Delete Member Modal */}
        {selectedMemberForDelete && (
          <DeleteMemberModal
            isOpen={showDeleteModal}
            onClose={() => setShowDeleteModal(false)}
            onSuccess={handleDeleteSuccess}
            member={selectedMemberForDelete}
            gymId={gymId}
          />
        )}
      </motion.div>
    </MemberErrorBoundary>
  );
}