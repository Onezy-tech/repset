'use client';

import {
  ContractType,
  DeductionType,
  SalaryType,
  ShiftType,
  StaffRoleType
} from '@/types/staff-roles';
import { useUser } from '@clerk/nextjs';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../../../../trpc';
import EmploymentDetailsForm from '../../management/staff/EmploymentDetailsForm';

interface InviteStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface FormData {
  name: string;
  email: string;
  phone: string;
  gymId: string;
  role: 'STAFF' | 'ADMIN';
  roleDefinitionId: string;
  startDate: string;
  salary: number;
  includeEmploymentDetails: boolean;

  // Enhanced employment details (now mandatory)
  employmentDetails: {
    // Salary Information
    baseSalary: number;
    salaryType: SalaryType;
    currency: string;

    // Working Hours
    regularHoursPerWeek: number;
    regularHoursPerDay: number;
    workDays: string[];
    startTime: string;
    endTime: string;

    // Shift Pattern
    shiftType: ShiftType;
    shifts: Array<{
      name: string;
      startTime: string;
      endTime: string;
      days: string[];
    }>;
    overtimeRate: number;

    // Leave Entitlements
    annualLeaveEntitlement: number;
    sickLeaveEntitlement: number;
    paidHolidays: string[];

    // Deduction Policies
    deductionPolicies: Array<{
      id: string;
      name: string;
      description: string;
      type: DeductionType;
      amount: number;
      conditions?: string;
      isActive: boolean;
    }>;

    // Benefits
    benefits: string[];

    // Contract Information
    contractType: ContractType;
    probationPeriod: number;
    noticePeriod: number;
  };
}

interface ValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  gymId?: string;
  role?: string;
  roleDefinitionId?: string;
  salary?: string;
  startDate?: string;

  // Employment details validation errors
  employmentDetails?: {
    baseSalary?: string;
    salaryType?: string;
    regularHoursPerWeek?: string;
    regularHoursPerDay?: string;
    workDays?: string;
    startTime?: string;
    endTime?: string;
    shiftType?: string;
    overtimeRate?: string;
    annualLeaveEntitlement?: string;
    sickLeaveEntitlement?: string;
    contractType?: string;
    probationPeriod?: string;
    noticePeriod?: string;
    deductionPolicies?: string;
  };
}

export default function InviteStaffModal({ isOpen, onClose, onSuccess }: InviteStaffModalProps) {
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [adminProfileId, setAdminProfileId] = useState<string>('');
  const [hasSubmissionError, setHasSubmissionError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isResending, setIsResending] = useState(false);

  // Helper function to get default employment details
  const getDefaultEmploymentDetails = () => ({
    baseSalary: 0,
    salaryType: SalaryType.MONTHLY,
    currency: 'INR',
    regularHoursPerWeek: 40,
    regularHoursPerDay: 8,
    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime: '09:00',
    endTime: '17:00',
    shiftType: ShiftType.FIXED,
    shifts: [],
    overtimeRate: 1.5,
    annualLeaveEntitlement: 21,
    sickLeaveEntitlement: 12,
    paidHolidays: [],
    deductionPolicies: [],
    benefits: [],
    contractType: ContractType.FULL_TIME,
    probationPeriod: 90,
    noticePeriod: 30,
  });

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    gymId: '',
    role: 'STAFF',
    roleDefinitionId: '',
    startDate: new Date().toISOString().split('T')[0] || '',
    salary: 0,
    includeEmploymentDetails: true,
    employmentDetails: getDefaultEmploymentDetails()
  });

  // Fetch user's gyms
  const { data: gymsData, isLoading: gymsLoading, error: gymsError } =
    api.gym.my.getMyGyms.useQuery(undefined, { enabled: isOpen && !!user });

  // Get admin profile
  const { data: adminProfile, isLoading: adminLoading, error: adminError } =
    api.user.getAdminProfile.useQuery(undefined, {
      enabled: isOpen && !!user,
    });

  const gyms = gymsData?.data ?? [];

  useEffect(() => {
    if (isOpen) {
      resetFormState();
    }
  }, [isOpen]);

  // Set admin profile ID when data is available
  useEffect(() => {
    if (adminProfile?.data?.id) {
      setAdminProfileId(adminProfile.data.id);
    }
  }, [adminProfile]);

  // Handle admin profile loading errors
  useEffect(() => {
    if (adminError && isOpen) {
      process.env.NODE_ENV === "development" && console.error('Admin profile loading error:', adminError);

      if (adminError.message.includes('network') || adminError.message.includes('fetch')) {
        toast.error('Network error loading admin profile', {
          description: 'Please check your connection and refresh the page.',
          duration: 6000,
        });
      } else if (adminError.message.includes('unauthorized') || adminError.message.includes('permission')) {
        toast.error('Access denied', {
          description: 'You do not have permission to access admin features.',
          duration: 6000,
        });
      } else {
        toast.error('Failed to load admin profile', {
          description: 'Some features may not work correctly. Please refresh the page.',
          duration: 6000,
        });
      }
    }
  }, [adminError, isOpen]);

  // Handle gym loading errors
  useEffect(() => {
    if (gymsError && isOpen) {
      process.env.NODE_ENV === "development" && console.error('Gyms loading error:', gymsError);

      if (gymsError.message.includes('network') || gymsError.message.includes('fetch')) {
        toast.error('Network error loading gyms', {
          description: 'Please check your connection and try again.',
          duration: 6000,
          action: {
            label: 'Retry',
            onClick: () => window.location.reload(),
          },
        });
      } else if (gymsError.message.includes('unauthorized') || gymsError.message.includes('permission')) {
        toast.error('Access denied', {
          description: 'You do not have permission to view gym information.',
          duration: 6000,
        });
      } else {
        toast.error('Failed to load gyms', {
          description: 'Unable to load gym information. Please refresh the page.',
          duration: 6000,
          action: {
            label: 'Retry',
            onClick: () => window.location.reload(),
          },
        });
      }
    }
  }, [gymsError, isOpen]);

  // Create enhanced staff invite mutation with proper loading states
  const createStaffInviteMutation = api.gym.staffInvites.createStaffInvite.useMutation({
    onSuccess: (data: any) => {
      if (data?.success && data?.data) {
        const inviteId = data.data.id;
        const invitationUrl = `${window.location.origin}/invitations/accept/${inviteId}`;
        setInviteLink(invitationUrl);
        setIsSuccess(true);
        setHasSubmissionError(false);

        toast.success('Staff invitation sent successfully!', {
          description: `${formData.name} will receive an email invitation.`,
          duration: 5000,
        });

        if (onSuccess) {
          try {
            onSuccess();
          } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error in onSuccess callback:', error);
          }
        }
      } else {
        setHasSubmissionError(true);
        toast.error('Unexpected response format', {
          description: 'The invitation may not have been sent correctly. Please try again.',
          duration: 5000,
        });
      }
    },
    onError: (error: any) => {
      setHasSubmissionError(true);
      setRetryCount(prev => prev + 1);

      process.env.NODE_ENV === "development" && console.error('Failed to send staff invite:', error);

      const errorMessage = error?.message || error?.data?.message || 'Unknown error';

      if (errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('NetworkError')) {
        toast.error('Network connection error', {
          description: 'Please check your internet connection and try again.',
          duration: 7000,
        });
        return;
      }

      if (errorMessage.includes('timeout') || errorMessage.includes('AbortError')) {
        toast.error('Request timed out', {
          description: 'The request took too long. Please try again.',
          duration: 7000,
        });
        return;
      }

      if (errorMessage.includes('already has access') || errorMessage.includes('already a staff member')) {
        toast.error('Staff member already exists', {
          description: 'This person is already a staff member of this gym.',
          duration: 6000,
        });
        return;
      }

      if (errorMessage.includes('already exists') || errorMessage.includes('invitation already sent') || errorMessage.includes('duplicate invitation')) {
        toast.error('Invitation already exists', {
          description: 'An invitation for this email has already been sent. Check pending invitations.',
          duration: 6000,
        });
        return;
      }

      if (errorMessage.includes('permission') || errorMessage.includes('unauthorized') || errorMessage.includes('forbidden')) {
        toast.error('Permission denied', {
          description: 'You do not have permission to invite staff to this gym.',
          duration: 6000,
        });
        return;
      }

      toast.error('Failed to send invitation', {
        description: errorMessage || 'An unexpected error occurred. Please try again later.',
        duration: 6000,
      });
    }
  });

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length > 255) {
      newErrors.name = 'Name must be less than 255 characters';
    } else if (!/^[a-zA-Z\s\-\.\']+$/.test(formData.name.trim())) {
      newErrors.name = 'Name can only contain letters, spaces, hyphens, dots, and apostrophes';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Valid email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Valid email is required';
    }

    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone is required';
    }

    // Assignment validation
    if (!formData.gymId) newErrors.gymId = 'Please select a gym';
    if (!formData.role) newErrors.role = 'Please select a role';

    // Role Definition validation
    if (!formData.roleDefinitionId || !formData.roleDefinitionId.trim()) {
      newErrors.roleDefinitionId = 'Please enter a role title';
    } else if (formData.roleDefinitionId.trim().length < 2) {
      newErrors.roleDefinitionId = 'Role title must be at least 2 characters';
    } else if (formData.roleDefinitionId.trim().length > 100) {
      newErrors.roleDefinitionId = 'Role title must be less than 100 characters';
    }

    // Employment Details validation
    const empErrors: ValidationErrors['employmentDetails'] = {};

    if (!formData.employmentDetails.baseSalary || formData.employmentDetails.baseSalary < 1000) {
      empErrors.baseSalary = 'Base salary must be at least ₹1,000';
    } else if (formData.employmentDetails.baseSalary > 10000000) {
      empErrors.baseSalary = 'Base salary cannot exceed ₹1,00,00,000';
    }

    if (!formData.employmentDetails.regularHoursPerWeek || formData.employmentDetails.regularHoursPerWeek <= 0) {
      empErrors.regularHoursPerWeek = 'Regular hours per week is required';
    } else if (formData.employmentDetails.regularHoursPerWeek > 168) {
      empErrors.regularHoursPerWeek = 'Cannot exceed 168 hours per week';
    }

    if (!formData.employmentDetails.regularHoursPerDay || formData.employmentDetails.regularHoursPerDay <= 0) {
      empErrors.regularHoursPerDay = 'Regular hours per day is required';
    } else if (formData.employmentDetails.regularHoursPerDay > 24) {
      empErrors.regularHoursPerDay = 'Cannot exceed 24 hours per day';
    }

    if (!formData.employmentDetails.workDays || formData.employmentDetails.workDays.length === 0) {
      empErrors.workDays = 'At least one working day must be selected';
    }

    if (!formData.employmentDetails.startTime) {
      empErrors.startTime = 'Start time is required';
    }
    if (!formData.employmentDetails.endTime) {
      empErrors.endTime = 'End time is required';
    }

    if (formData.employmentDetails.overtimeRate < 0 || formData.employmentDetails.overtimeRate > 5) {
      empErrors.overtimeRate = 'Overtime rate must be between 0 and 5';
    }

    if (formData.employmentDetails.annualLeaveEntitlement < 0 || formData.employmentDetails.annualLeaveEntitlement > 365) {
      empErrors.annualLeaveEntitlement = 'Annual leave must be between 0 and 365 days';
    }
    if (formData.employmentDetails.sickLeaveEntitlement < 0 || formData.employmentDetails.sickLeaveEntitlement > 365) {
      empErrors.sickLeaveEntitlement = 'Sick leave must be between 0 and 365 days';
    }

    if (!formData.employmentDetails.contractType) {
      empErrors.contractType = 'Contract type is required';
    }

    if (formData.employmentDetails.probationPeriod !== undefined && (formData.employmentDetails.probationPeriod < 0 || formData.employmentDetails.probationPeriod > 365)) {
      empErrors.probationPeriod = 'Probation period must be between 0 and 365 days';
    }
    if (formData.employmentDetails.noticePeriod !== undefined && (formData.employmentDetails.noticePeriod < 0 || formData.employmentDetails.noticePeriod > 365)) {
      empErrors.noticePeriod = 'Notice period must be between 0 and 365 days';
    }

    // Start date validation
    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    } else {
      const startDate = new Date(formData.startDate);
      const today = new Date();
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

      if (startDate < yesterday) {
        newErrors.startDate = 'Start date must be today or in the future';
      }
    }

    if (Object.keys(empErrors).length > 0) {
      newErrors.employmentDetails = empErrors;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form', {
        description: 'Check all required fields and correct any validation errors.',
        duration: 5000,
      });
      return;
    }

    setHasSubmissionError(false);
    setIsSubmitting(true);

    try {
      if (!adminProfileId) {
        toast.error('Admin profile not loaded', {
          description: 'Please refresh the page and try again.',
          duration: 5000,
        });
        setHasSubmissionError(true);
        return;
      }

      if (!formData.gymId) {
        toast.error('No gym selected', {
          description: 'Please select a gym before sending the invitation.',
          duration: 5000,
        });
        setHasSubmissionError(true);
        return;
      }

      const staffInviteData = {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        roleType: formData.roleDefinitionId.trim() as StaffRoleType,
        department: 'General',
        startDate: formData.startDate,
        employmentDetails: {
          baseSalary: formData.employmentDetails.baseSalary,
          salaryType: formData.employmentDetails.salaryType,
          currency: formData.employmentDetails.currency,
          workingHours: {
            regularHoursPerWeek: formData.employmentDetails.regularHoursPerWeek,
            regularHoursPerDay: formData.employmentDetails.regularHoursPerDay,
            workDays: formData.employmentDetails.workDays,
            startTime: formData.employmentDetails.startTime,
            endTime: formData.employmentDetails.endTime,
          },
          shiftPattern: {
            type: formData.employmentDetails.shiftType,
            shifts: formData.employmentDetails.shifts,
          },
          overtimeRate: formData.employmentDetails.overtimeRate || 1.5,
          annualLeaveEntitlement: formData.employmentDetails.annualLeaveEntitlement,
          sickLeaveEntitlement: formData.employmentDetails.sickLeaveEntitlement,
          paidHolidays: formData.employmentDetails.paidHolidays,
          deductionPolicies: formData.employmentDetails.deductionPolicies,
          benefits: formData.employmentDetails.benefits || [],
          contractType: formData.employmentDetails.contractType,
          probationPeriod: formData.employmentDetails.probationPeriod,
          noticePeriod: formData.employmentDetails.noticePeriod,
        },
        invitedByAdminProfileId: adminProfileId,
      };

      await createStaffInviteMutation.mutateAsync(staffInviteData);
      setRetryCount(0);
    } catch (error) {
      setHasSubmissionError(true);
      setRetryCount(prev => prev + 1);
      process.env.NODE_ENV === "development" && console.error('Failed to send staff invite:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormState = () => {
    setIsSuccess(false);
    setErrors({});
    setAdminProfileId('');
    setHasSubmissionError(false);
    setRetryCount(0);
    setInviteLink('');
    setIsResending(false);
    setFormData({
      name: '',
      email: '',
      phone: '',
      gymId: '',
      role: 'STAFF',
      roleDefinitionId: '',
      startDate: new Date().toISOString().split('T')[0] || '',
      salary: 0,
      includeEmploymentDetails: true,
      employmentDetails: getDefaultEmploymentDetails()
    });
  };

  const handleClose = () => {
    if (!isSubmitting && !createStaffInviteMutation.isPending && !isResending) {
      resetFormState();
      onClose();
    }
  };

  const copyInviteLink = async () => {
    if (!inviteLink) {
      toast.error('No invitation link available', {
        description: 'The invitation link is not ready yet.',
        duration: 4000,
      });
      return;
    }

    try {
      if (!navigator.clipboard) {
        const textArea = document.createElement('textarea');
        textArea.value = inviteLink;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
          const successful = document.execCommand('copy');
          if (successful) {
            toast.success('Invitation link copied!', {
              description: 'The link has been copied to your clipboard.',
              duration: 4000,
            });
          } else {
            throw new Error('Copy command failed');
          }
        } catch (err) {
          process.env.NODE_ENV === "development" && console.error('Fallback copy failed:', err);
          toast.error('Copy failed', {
            description: 'Please manually copy the link from the text field.',
            duration: 5000,
          });
        } finally {
          document.body.removeChild(textArea);
        }
        return;
      }

      await navigator.clipboard.writeText(inviteLink);
      toast.success('Invitation link copied!', {
        description: 'The link has been copied to your clipboard.',
        duration: 4000,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Copy to clipboard failed:', error);
      toast.error('Failed to copy link', {
        description: 'Please try copying the link manually from the text field.',
        duration: 5000,
      });
    }
  };

  const resendInvite = async () => {
    if (!inviteLink || isResending) {
      return;
    }

    setIsResending(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      toast.success('Invitation resent successfully!', {
        description: `A new invitation email has been sent to ${formData.email}`,
        duration: 5000,
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Failed to resend invitation:', error);
      toast.error('Failed to resend invitation', {
        description: 'Please try again later.',
        duration: 5000,
      });
    } finally {
      setIsResending(false);
    }
  };

  const getDepartmentColor = (department: string) => {
    const colors = {
      'Fitness': 'bg-green-500/10 text-green-400 border-green-500/20',
      'Operations': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      'Management': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      'Health': 'bg-teal-500/10 text-teal-400 border-teal-500/20',
      'Sales': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
      'General': 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    };
    return colors[department as keyof typeof colors] || 'bg-gray-500/10 text-gray-400 border-gray-500/20';
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-2 sm:p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-6xl max-h-[98vh] sm:max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-lg sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {!isSuccess ? (
            <>
              {/* Header */}
              <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Invite Staff Member</h2>
                  <p className="text-gray-400 text-sm">Complete all details to send invitation</p>
                </div>
                <motion.button
                  whileHover={{ scale: isSubmitting || createStaffInviteMutation.isPending ? 1 : 1.05, rotate: isSubmitting || createStaffInviteMutation.isPending ? 0 : 90 }}
                  whileTap={{ scale: isSubmitting || createStaffInviteMutation.isPending ? 1 : 0.95 }}
                  onClick={handleClose}
                  disabled={isSubmitting || createStaffInviteMutation.isPending}
                  className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  title={isSubmitting || createStaffInviteMutation.isPending ? 'Please wait...' : 'Close'}
                >
                  <i className="ri-close-line text-lg sm:text-xl"></i>
                </motion.button>
              </div>

              {/* Form Content - Scrollable */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="max-w-5xl mx-auto space-y-6">

                  {/* Contact Information Section */}
                  <div className="bg-gray-800/30 rounded-xl p-4 sm:p-6 border border-gray-700/50">
                    <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                      <i className="ri-user-line text-red-400"></i>
                      Contact Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Full Name <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, name: e.target.value }));
                            if (errors.name) {
                              setErrors(prev => ({ ...prev, name: undefined }));
                            }
                          }}
                          placeholder="Enter staff member's full name"
                          disabled={isSubmitting || createStaffInviteMutation.isPending}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.name ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.name && (
                          <p className="text-red-400 text-xs mt-1">{errors.name}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Email Address <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, email: e.target.value }));
                            if (errors.email) {
                              setErrors(prev => ({ ...prev, email: undefined }));
                            }
                          }}
                          placeholder="staff@example.com"
                          disabled={isSubmitting || createStaffInviteMutation.isPending}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.email ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.email && (
                          <p className="text-red-400 text-xs mt-1">{errors.email}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Phone Number <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, phone: e.target.value }));
                            if (errors.phone) {
                              setErrors(prev => ({ ...prev, phone: undefined }));
                            }
                          }}
                          placeholder="+91 9876543210"
                          disabled={isSubmitting || createStaffInviteMutation.isPending}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.phone ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.phone && (
                          <p className="text-red-400 text-xs mt-1">{errors.phone}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Assignment Section */}
                  <div className="bg-gray-800/30 rounded-xl p-4 sm:p-6 border border-gray-700/50">
                    <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                      <i className="ri-building-line text-blue-400"></i>
                      Gym Assignment
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Select Gym <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={formData.gymId}
                            onChange={e => setFormData(prev => ({ ...prev, gymId: e.target.value }))}
                            disabled={gymsLoading || isSubmitting || createStaffInviteMutation.isPending}
                            className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8 disabled:opacity-50 disabled:cursor-not-allowed ${errors.gymId ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                              }`}
                          >
                            <option value="">
                              {gymsLoading ? 'Loading gyms...' : 'Choose a gym location'}
                            </option>
                            {gyms.map((gym: any) => (
                              <option key={gym.id} value={gym.id}>
                                {gym.name} - {gym.address}
                              </option>
                            ))}
                          </select>
                          {gymsLoading && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <i className="ri-loader-4-line animate-spin text-gray-400"></i>
                            </div>
                          )}
                        </div>
                        {errors.gymId && (
                          <p className="text-red-400 text-xs mt-1">{errors.gymId}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Start Date <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="date"
                          value={formData.startDate}
                          onChange={e => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                          disabled={isSubmitting || createStaffInviteMutation.isPending}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.startDate ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.startDate && (
                          <p className="text-red-400 text-xs mt-1">{errors.startDate}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Role Definition Section */}
                  <div className="bg-gray-800/30 rounded-xl p-4 sm:p-6 border border-gray-700/50">
                    <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                      <i className="ri-user-star-line text-purple-400"></i>
                      Role & Position
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Role Title <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.roleDefinitionId}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, roleDefinitionId: e.target.value }));
                            if (errors.roleDefinitionId) {
                              setErrors(prev => ({ ...prev, roleDefinitionId: undefined }));
                            }
                          }}
                          placeholder="e.g., Personal Trainer, Front Desk Manager, Nutritionist"
                          disabled={isSubmitting || createStaffInviteMutation.isPending}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.roleDefinitionId ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.roleDefinitionId && (
                          <p className="text-red-400 text-xs mt-1">{errors.roleDefinitionId}</p>
                        )}
                        <p className="text-gray-500 text-xs mt-2">
                          Enter the job title or position for this staff member
                        </p>
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Quick Suggestions
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {['Personal Trainer', 'Fitness Instructor', 'Front Desk', 'Manager', 'Nutritionist', 'Maintenance'].map(suggestion => (
                            <motion.button
                              key={suggestion}
                              type="button"
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setFormData(prev => ({ ...prev, roleDefinitionId: suggestion }));
                                if (errors.roleDefinitionId) {
                                  setErrors(prev => ({ ...prev, roleDefinitionId: undefined }));
                                }
                              }}
                              disabled={isSubmitting || createStaffInviteMutation.isPending}
                              className="px-3 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20 rounded-lg text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {suggestion}
                            </motion.button>
                          ))}
                        </div>
                        <p className="text-gray-500 text-xs mt-2">
                          Click to use a common role title
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Employment Details Section */}
                  <div className="bg-gray-800/30 rounded-xl p-4 sm:p-6 border border-gray-700/50">
                    <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                      <i className="ri-briefcase-line text-green-400"></i>
                      Employment Details
                    </h3>
                    <EmploymentDetailsForm
                      formData={formData.employmentDetails}
                      onChange={(employmentDetails) => setFormData(prev => ({ ...prev, employmentDetails }))}
                      errors={errors.employmentDetails || {}}
                      disabled={isSubmitting || createStaffInviteMutation.isPending}
                    />
                  </div>
                </div>
              </div>

              {/* Footer - Fixed */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 sm:p-6 border-t border-gray-800/50 flex-shrink-0 bg-gray-900/50">
                {hasSubmissionError && retryCount > 0 && (
                  <div className="flex items-center gap-2 text-red-400 text-sm">
                    <i className="ri-error-warning-line"></i>
                    <span>Attempt {retryCount} failed</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:ml-auto">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleClose}
                    disabled={isSubmitting || createStaffInviteMutation.isPending}
                    className="px-6 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                  >
                    Cancel
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: isSubmitting || createStaffInviteMutation.isPending ? 1 : 1.02 }}
                    whileTap={{ scale: isSubmitting || createStaffInviteMutation.isPending ? 1 : 0.98 }}
                    onClick={handleSubmit}
                    disabled={isSubmitting || createStaffInviteMutation.isPending}
                    className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium flex items-center justify-center gap-2"
                  >
                    {isSubmitting || createStaffInviteMutation.isPending ? (
                      <>
                        <i className="ri-loader-4-line animate-spin"></i>
                        Sending Invitation...
                      </>
                    ) : (
                      <>
                        <i className="ri-send-plane-line"></i>
                        Send Invitation
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </>
          ) : (
            // Success State
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 sm:p-8 text-center flex-1 flex flex-col justify-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
              >
                <i className="ri-check-line text-4xl text-green-400"></i>
              </motion.div>

              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Invitation Sent Successfully!</h2>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                {formData.name} will receive an email invitation at {formData.email}
              </p>

              <div className="max-w-md mx-auto space-y-4 w-full">
                <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                  <label className="block text-white font-medium mb-2 text-sm">Invitation Link</label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-xs sm:text-sm select-all"
                      onClick={(e) => e.currentTarget.select()}
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={copyInviteLink}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors duration-200 whitespace-nowrap flex items-center justify-center gap-2 text-sm font-medium"
                    >
                      <i className="ri-clipboard-line"></i>
                      Copy Link
                    </motion.button>
                  </div>
                  <p className="text-gray-500 text-xs mt-2">
                    Share this link directly with the staff member if needed
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <motion.button
                    whileHover={{ scale: isResending ? 1 : 1.02 }}
                    whileTap={{ scale: isResending ? 1 : 0.98 }}
                    onClick={resendInvite}
                    disabled={isResending}
                    className="flex-1 px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium flex items-center justify-center gap-2"
                  >
                    {isResending ? (
                      <>
                        <i className="ri-loader-4-line animate-spin"></i>
                        Sending...
                      </>
                    ) : (
                      <>
                        <i className="ri-mail-send-line"></i>
                        Resend Email
                      </>
                    )}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (onSuccess) {
                        try {
                          onSuccess();
                        } catch (error) {
                          process.env.NODE_ENV === "development" && console.error('Error in final onSuccess callback:', error);
                        }
                      }

                      toast.success('Staff invitation completed!', {
                        description: 'You can now view the pending invitation in your staff list.',
                        duration: 3000,
                      });

                      handleClose();
                    }}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <i className="ri-check-line"></i>
                    Done
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence >
  );
}
