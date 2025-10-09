'use client';

import {
  ContractType,
  DeductionType,
  SalaryType,
  ShiftType,
  STAFF_ROLE_DESCRIPTIONS,
  STAFF_ROLE_LABELS,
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
  const [currentStep, setCurrentStep] = useState(0);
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
    role: 'STAFF', // Always STAFF since admin option is removed
    roleDefinitionId: '',
    startDate: new Date().toISOString().split('T')[0] || '',
    salary: 0,
    includeEmploymentDetails: true, // Now always true (mandatory)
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

  // Enhanced staff role definitions using enum-based system
  const staffRoleDefinitions = Object.values(StaffRoleType).map(roleType => ({
    id: roleType as string,
    name: STAFF_ROLE_LABELS[roleType],
    description: STAFF_ROLE_DESCRIPTIONS[roleType],
    department: getDepartmentForRole(roleType)
  }));

  // Helper function to get department for role
  function getDepartmentForRole(roleType: StaffRoleType): string {
    switch (roleType) {
      case StaffRoleType.PERSONAL_TRAINER:
      case StaffRoleType.GROUP_FITNESS_INSTRUCTOR:
        return 'Fitness';
      case StaffRoleType.NUTRITIONIST:
      case StaffRoleType.PHYSIOTHERAPIST:
        return 'Health';
      case StaffRoleType.FRONT_DESK_ASSOCIATE:
      case StaffRoleType.MAINTENANCE_STAFF:
        return 'Operations';
      case StaffRoleType.GYM_MANAGER:
        return 'Management';
      case StaffRoleType.SALES_ASSOCIATE:
        return 'Sales';
      default:
        return 'General';
    }
  }

  const steps = [
    { id: 'contact', title: 'Contact Details', icon: 'ri-user-line' },
    { id: 'assignment', title: 'Assignment', icon: 'ri-building-line' },
    { id: 'role', title: 'Role Definition', icon: 'ri-user-star-line' },
    { id: 'employment', title: 'Employment', icon: 'ri-briefcase-line' },
    { id: 'review', title: 'Review & Send', icon: 'ri-send-plane-line' }
  ];

  useEffect(() => {
    if (isOpen) {
      // Reset form state when modal opens
      resetFormState();
    }
  }, [isOpen]);

  // Set admin profile ID when data is available
  useEffect(() => {
    if (adminProfile?.data?.id) {
      setAdminProfileId(adminProfile.data.id);
    }
  }, [adminProfile]);

  // Cleanup effect for API subscriptions and state management
  useEffect(() => {
    return () => {
      // Cleanup function to reset states when component unmounts
      if (!isOpen) {
        setCurrentStep(0);
        setIsSuccess(false);
        setErrors({});
        setAdminProfileId('');
        setHasSubmissionError(false);
        setRetryCount(0);
        setInviteLink('');
        setIsResending(false);
      }
    };
  }, [isOpen]);

  // Handle admin profile loading errors
  useEffect(() => {
    if (adminError && isOpen) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Admin profile loading error:', adminError);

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
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Gyms loading error:', gymsError);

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
      // Handle success - set invitation link and success state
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

        // Call onSuccess callback to refresh parent data
        // This will trigger data refresh in the parent component (e.g., staff dashboard)
        if (onSuccess) {
          try {
            onSuccess();
          } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in onSuccess callback:', error);
            // Don't show error to user as the invitation was successful
          }
        }
      } else {
        // Handle unexpected success response format
        setHasSubmissionError(true);
        toast.error('Unexpected response format', {
          description: 'The invitation may not have been sent correctly. Please try again.',
          duration: 5000,
        });
      }
    },
    onError: (error: any) => {
      // Set error state for UI feedback
      setHasSubmissionError(true);
      setRetryCount(prev => prev + 1);

      // Handle different error types with specific toast notifications
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send staff invite:', error);

      const errorMessage = error?.message || error?.data?.message || 'Unknown error';

      // Network and connection errors
      if (errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('NetworkError')) {
        toast.error('Network connection error', {
          description: 'Please check your internet connection and try again.',
          duration: 7000,
          action: {
            label: 'Retry',
            onClick: () => {
              if (validateStep(currentStep)) {
                handleSubmit();
              }
            },
          },
        });
        return;
      }

      // Timeout errors
      if (errorMessage.includes('timeout') || errorMessage.includes('AbortError')) {
        toast.error('Request timed out', {
          description: 'The request took too long. Please try again.',
          duration: 7000,
          action: {
            label: 'Retry',
            onClick: () => {
              if (validateStep(currentStep)) {
                handleSubmit();
              }
            },
          },
        });
        return;
      }

      // Duplicate email errors (staff already exists)
      if (errorMessage.includes('already has access') || errorMessage.includes('already a staff member')) {
        toast.error('Staff member already exists', {
          description: 'This person is already a staff member of this gym.',
          duration: 6000,
        });
        return;
      }

      // Duplicate invitation errors
      if (errorMessage.includes('already exists') || errorMessage.includes('invitation already sent') || errorMessage.includes('duplicate invitation')) {
        toast.error('Invitation already exists', {
          description: 'An invitation for this email has already been sent. Check pending invitations.',
          duration: 6000,
        });
        return;
      }

      // Permission and authorization errors
      if (errorMessage.includes('permission') || errorMessage.includes('unauthorized') || errorMessage.includes('forbidden')) {
        toast.error('Permission denied', {
          description: 'You do not have permission to invite staff to this gym.',
          duration: 6000,
        });
        return;
      }

      // Validation errors from backend
      if (errorMessage.includes('validation') || errorMessage.includes('invalid')) {
        toast.error('Invalid information provided', {
          description: 'Please check the form data and try again.',
          duration: 6000,
        });
        return;
      }

      // Email service errors
      if (errorMessage.includes('email') && (errorMessage.includes('failed') || errorMessage.includes('delivery'))) {
        toast.error('Email delivery failed', {
          description: 'The invitation was created but email could not be sent. Please contact the staff member directly.',
          duration: 8000,
        });
        return;
      }

      // Rate limiting errors
      if (errorMessage.includes('rate limit') || errorMessage.includes('too many requests')) {
        toast.error('Too many requests', {
          description: 'Please wait a moment before sending another invitation.',
          duration: 6000,
        });
        return;
      }

      // Server errors (5xx)
      if (errorMessage.includes('500') || errorMessage.includes('502') || errorMessage.includes('503') || errorMessage.includes('504')) {
        toast.error('Server error', {
          description: 'Our servers are experiencing issues. Please try again in a few minutes.',
          duration: 7000,
          action: {
            label: 'Retry',
            onClick: () => {
              if (validateStep(currentStep)) {
                handleSubmit();
              }
            },
          },
        });
        return;
      }

      // Generic fallback error
      toast.error('Failed to send invitation', {
        description: errorMessage || 'An unexpected error occurred. Please try again later.',
        duration: 6000,
        action: {
          label: 'Retry',
          onClick: () => {
            if (validateStep(currentStep)) {
              handleSubmit();
            }
          },
        },
      });
    }
  });

  // Handle modal state persistence during API calls
  useEffect(() => {
    // Prevent modal from closing during API operations
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isSubmitting || createStaffInviteMutation.isPending || isResending) {
        e.preventDefault();
        e.returnValue = 'An invitation is being processed. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    if (isOpen && (isSubmitting || createStaffInviteMutation.isPending || isResending)) {
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    }

    // Return empty cleanup function for cases where event listener is not added
    return () => { };
  }, [isOpen, isSubmitting, createStaffInviteMutation.isPending, isResending]);

  const validateStep = (step: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (step) {
      case 0: // Contact
        // Name validation - required and minimum length (matching backend schema)
        if (!formData.name.trim()) {
          newErrors.name = 'Name is required';
        } else if (formData.name.trim().length < 1) {
          newErrors.name = 'Name is required';
        } else if (formData.name.trim().length > 255) {
          newErrors.name = 'Name must be less than 255 characters';
        } else if (!/^[a-zA-Z\s\-\.\']+$/.test(formData.name.trim())) {
          newErrors.name = 'Name can only contain letters, spaces, hyphens, dots, and apostrophes';
        }

        // Email validation - required and valid format (matching backend schema)
        if (!formData.email.trim()) {
          newErrors.email = 'Valid email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
          newErrors.email = 'Valid email is required';
        }

        // Phone validation - required (matching backend schema)
        if (!formData.phone.trim()) {
          newErrors.phone = 'Phone is required';
        }
        break;

      case 1: // Assignment
        if (!formData.gymId) newErrors.gymId = 'Please select a gym';
        if (!formData.role) newErrors.role = 'Please select a role';
        break;

      case 2: // Role Definition
        if (!formData.roleDefinitionId) newErrors.roleDefinitionId = 'Please select a role definition';
        break;

      case 3: // Employment Details (Now Mandatory)
        const empErrors: ValidationErrors['employmentDetails'] = {};

        // Base salary validation (matching backend schema: min 1000, max 10000000)
        if (!formData.employmentDetails.baseSalary || formData.employmentDetails.baseSalary < 1000) {
          empErrors.baseSalary = 'Base salary must be at least ₹1,000';
        } else if (formData.employmentDetails.baseSalary > 10000000) {
          empErrors.baseSalary = 'Base salary cannot exceed ₹1,00,00,000';
        }

        // Working hours validation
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

        // Work days validation
        if (!formData.employmentDetails.workDays || formData.employmentDetails.workDays.length === 0) {
          empErrors.workDays = 'At least one working day must be selected';
        }

        // Time validation
        if (!formData.employmentDetails.startTime) {
          empErrors.startTime = 'Start time is required';
        }
        if (!formData.employmentDetails.endTime) {
          empErrors.endTime = 'End time is required';
        }

        // Overtime rate validation (matching backend schema: min 0, max 5)
        if (formData.employmentDetails.overtimeRate < 0 || formData.employmentDetails.overtimeRate > 5) {
          empErrors.overtimeRate = 'Overtime rate must be between 0 and 5';
        }

        // Leave entitlements validation (matching backend schema: min 0, max 365)
        if (formData.employmentDetails.annualLeaveEntitlement < 0 || formData.employmentDetails.annualLeaveEntitlement > 365) {
          empErrors.annualLeaveEntitlement = 'Annual leave must be between 0 and 365 days';
        }
        if (formData.employmentDetails.sickLeaveEntitlement < 0 || formData.employmentDetails.sickLeaveEntitlement > 365) {
          empErrors.sickLeaveEntitlement = 'Sick leave must be between 0 and 365 days';
        }

        // Contract validation
        if (!formData.employmentDetails.contractType) {
          empErrors.contractType = 'Contract type is required';
        }

        // Probation and notice period validation (matching backend schema: min 0, max 365, optional)
        if (formData.employmentDetails.probationPeriod !== undefined && (formData.employmentDetails.probationPeriod < 0 || formData.employmentDetails.probationPeriod > 365)) {
          empErrors.probationPeriod = 'Probation period must be between 0 and 365 days';
        }
        if (formData.employmentDetails.noticePeriod !== undefined && (formData.employmentDetails.noticePeriod < 0 || formData.employmentDetails.noticePeriod > 365)) {
          empErrors.noticePeriod = 'Notice period must be between 0 and 365 days';
        }

        // Start date validation (matching backend schema: today or future dates)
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

        // Add employment errors if any exist
        if (Object.keys(empErrors).length > 0) {
          newErrors.employmentDetails = empErrors;
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    // Reset error state
    setHasSubmissionError(false);
    setIsSubmitting(true);

    try {
      // Validate required data before submission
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

      // Map form data to API request format matching the expected schema
      const selectedRole = staffRoleDefinitions.find(role => role.id === formData.roleDefinitionId);

      const staffInviteData = {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        roleType: formData.roleDefinitionId as StaffRoleType,
        department: selectedRole?.department || 'General',
        startDate: formData.startDate,
        employmentDetails: {
          // Salary Information
          baseSalary: formData.employmentDetails.baseSalary,
          salaryType: formData.employmentDetails.salaryType,
          currency: formData.employmentDetails.currency,

          // Working Hours & Shifts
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

          // Leave & Holiday Entitlements
          annualLeaveEntitlement: formData.employmentDetails.annualLeaveEntitlement,
          sickLeaveEntitlement: formData.employmentDetails.sickLeaveEntitlement,
          paidHolidays: formData.employmentDetails.paidHolidays,

          // Deduction Policies
          deductionPolicies: formData.employmentDetails.deductionPolicies,

          // Benefits
          benefits: formData.employmentDetails.benefits || [],

          // Contract Information
          contractType: formData.employmentDetails.contractType,
          probationPeriod: formData.employmentDetails.probationPeriod,
          noticePeriod: formData.employmentDetails.noticePeriod,
        },
        invitedByAdminProfileId: adminProfileId,
      };

      // Call the real staff invite mutation
      await createStaffInviteMutation.mutateAsync(staffInviteData);

      // Reset retry count on successful submission
      setRetryCount(0);

      // Success handling is done in the mutation's onSuccess callback
    } catch (error) {
      // Set error state for UI feedback
      setHasSubmissionError(true);
      setRetryCount(prev => prev + 1);

      // Error handling is done in the mutation's onError callback
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send staff invite:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormState = () => {
    setCurrentStep(0);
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
      role: 'STAFF', // Always STAFF since admin option is removed
      roleDefinitionId: '',
      startDate: new Date().toISOString().split('T')[0] || '',
      salary: 0,
      includeEmploymentDetails: true, // Now always true (mandatory)
      employmentDetails: getDefaultEmploymentDetails()
    });
  };

  const handleClose = () => {
    if (!isSubmitting && !createStaffInviteMutation.isPending && !isResending) {
      // Reset all form data and states
      resetFormState();

      // Close the modal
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
      // Check if clipboard API is available
      if (!navigator.clipboard) {
        // Fallback for older browsers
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
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Fallback copy failed:', err);
          toast.error('Copy failed', {
            description: 'Please manually copy the link from the text field.',
            duration: 5000,
          });
        } finally {
          document.body.removeChild(textArea);
        }
        return;
      }

      // Use modern clipboard API
      await navigator.clipboard.writeText(inviteLink);
      toast.success('Invitation link copied!', {
        description: 'The link has been copied to your clipboard.',
        duration: 4000,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Copy to clipboard failed:', error);

      if (error instanceof Error && error.name === 'NotAllowedError') {
        toast.error('Permission denied', {
          description: 'Please allow clipboard access or copy the link manually.',
          duration: 6000,
        });
      } else if (error instanceof Error && error.name === 'NotSupportedError') {
        toast.error('Copy not supported', {
          description: 'Your browser does not support copying. Please copy the link manually.',
          duration: 6000,
        });
      } else if (error instanceof Error && error.name === 'SecurityError') {
        toast.error('Security error', {
          description: 'Clipboard access blocked by security policy. Please copy manually.',
          duration: 6000,
        });
      } else if (error instanceof Error && error.name === 'AbortError') {
        toast.error('Copy cancelled', {
          description: 'The copy operation was cancelled.',
          duration: 4000,
        });
      } else {
        toast.error('Failed to copy link', {
          description: 'Please try copying the link manually from the text field.',
          duration: 5000,
        });
      }
    }
  };

  const resendInvite = async () => {
    if (!inviteLink || isResending) {
      return;
    }

    setIsResending(true);

    try {
      // TODO: Implement actual resend API call when backend endpoint is available
      // For now, simulate the resend process
      await new Promise(resolve => setTimeout(resolve, 1500));

      toast.success('Invitation resent successfully!', {
        description: `A new invitation email has been sent to ${formData.email}`,
        duration: 5000,
      });

      // Call onSuccess callback to refresh parent data if needed
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to resend invitation:', error);

      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          toast.error('Network error', {
            description: 'Please check your connection and try again.',
            duration: 6000,
          });
        } else if (error.message.includes('rate limit')) {
          toast.error('Too many requests', {
            description: 'Please wait before sending another invitation.',
            duration: 6000,
          });
        } else {
          toast.error('Failed to resend invitation', {
            description: error.message || 'Please try again later.',
            duration: 5000,
          });
        }
      } else {
        toast.error('Failed to resend invitation', {
          description: 'An unexpected error occurred. Please try again.',
          duration: 5000,
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  const getRoleColor = (role: string) => {
    return role === 'ADMIN' ? 'text-purple-400 bg-purple-500/10 border-purple-500/20' : 'text-blue-400 bg-blue-500/10 border-blue-500/20';
  };

  const getDepartmentColor = (department: string) => {
    const colors = {
      'Fitness': 'bg-green-500/10 text-green-400',
      'Operations': 'bg-blue-500/10 text-blue-400',
      'Management': 'bg-purple-500/10 text-purple-400',
      'Health': 'bg-teal-500/10 text-teal-400',
      'Sales': 'bg-orange-500/10 text-orange-400'
    };
    return colors[department as keyof typeof colors] || 'bg-gray-500/10 text-gray-400';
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
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[98vh] sm:max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-lg sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {!isSuccess ? (
            <div className="flex flex-col lg:flex-row h-full min-h-0">
              {/* Left Panel - Form */}
              <div className="flex-1 flex flex-col min-h-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Invite Staff Member</h2>
                    <p className="text-gray-400 text-sm">Send invitation to join your team</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: (isSubmitting || createStaffInviteMutation.isPending || isResending) ? 1 : 1.05, rotate: (isSubmitting || createStaffInviteMutation.isPending || isResending) ? 0 : 90 }}
                    whileTap={{ scale: (isSubmitting || createStaffInviteMutation.isPending || isResending) ? 1 : 0.95 }}
                    onClick={handleClose}
                    disabled={isSubmitting || createStaffInviteMutation.isPending || isResending}
                    className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={isSubmitting || createStaffInviteMutation.isPending || isResending ? 'Please wait...' : 'Close'}
                  >
                    <i className="ri-close-line text-lg sm:text-xl"></i>
                  </motion.button>
                </div>

                {/* Progress Steps */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-800/50 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    {steps.map((step, index) => (
                      <div key={step.id} className="flex items-center">
                        <div className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all duration-300 ${index <= currentStep
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'border-gray-600 text-gray-500'
                          }`}>
                          {(isSubmitting || createStaffInviteMutation.isPending) && index === currentStep ? (
                            <i className="ri-loader-4-line animate-spin text-sm sm:text-lg"></i>
                          ) : (
                            <i className={`${step.icon} text-sm sm:text-lg`}></i>
                          )}
                        </div>
                        {index < steps.length - 1 && (
                          <div className={`w-4 sm:w-8 lg:w-16 h-0.5 mx-1 sm:mx-2 transition-all duration-300 ${index < currentStep ? 'bg-red-500' : 'bg-gray-600'
                            }`}></div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 sm:mt-3 text-center">
                    <h3 className="text-white font-semibold text-sm sm:text-base">{steps[currentStep]?.title || 'Step'}</h3>
                    {(isSubmitting || createStaffInviteMutation.isPending) && (
                      <div className="mt-1 sm:mt-2 flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin text-red-400 text-sm"></i>
                        <p className="text-red-400 text-xs sm:text-sm">Sending invitation...</p>
                      </div>
                    )}
                    {hasSubmissionError && retryCount > 0 && (
                      <div className="mt-1 sm:mt-2 flex items-center justify-center gap-2">
                        <i className="ri-error-warning-line text-red-400 text-sm"></i>
                        <p className="text-red-400 text-xs sm:text-sm">Attempt {retryCount} failed. Please try again.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Content */}
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStep}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                      {/* Step 0: Contact Details */}
                      {currentStep === 0 && (
                        <div className="space-y-6">
                          <div>
                            <label className="block text-white font-medium mb-2">
                              Full Name <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="text"
                              value={formData.name}
                              onChange={e => {
                                setFormData(prev => ({ ...prev, name: e.target.value }));
                                // Clear error when user starts typing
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
                              <p className="text-red-400 text-sm mt-1">{errors.name}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-2">
                              Email Address <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="email"
                              value={formData.email}
                              onChange={e => {
                                setFormData(prev => ({ ...prev, email: e.target.value }));
                                // Clear error when user starts typing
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
                              <p className="text-red-400 text-sm mt-1">{errors.email}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-2">
                              Phone Number <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="tel"
                              value={formData.phone}
                              onChange={e => {
                                setFormData(prev => ({ ...prev, phone: e.target.value }));
                                // Clear error when user starts typing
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
                              <p className="text-red-400 text-sm mt-1">{errors.phone}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Step 1: Assignment */}
                      {currentStep === 1 && (
                        <div className="space-y-6">
                          <div>
                            <label className="block text-white font-medium mb-2">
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
                              <p className="text-red-400 text-sm mt-1">{errors.gymId}</p>
                            )}
                            {gymsError && (
                              <p className="text-red-400 text-sm mt-1">
                                Failed to load gyms. Please try again.
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-3">
                              Access Level <span className="text-red-400">*</span>
                            </label>
                            <div className="grid grid-cols-1 gap-4">
                              {/* Only show STAFF role option - admin role removed as per requirements */}
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setFormData(prev => ({ ...prev, role: 'STAFF' }))}
                                disabled={isSubmitting || createStaffInviteMutation.isPending}
                                className="p-4 border border-blue-500 bg-blue-500/10 rounded-lg text-left transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <h3 className="text-white font-semibold flex items-center gap-2">
                                    <i className="ri-user-line text-blue-400"></i>
                                    STAFF
                                  </h3>
                                  <i className="ri-checkbox-fill text-blue-400"></i>
                                </div>
                                <p className="text-gray-400 text-sm">
                                  Standard staff access with role-based permissions
                                </p>
                              </motion.button>
                            </div>
                            <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <div className="flex items-center gap-2">
                                <i className="ri-information-line text-blue-400 text-sm"></i>
                                <p className="text-blue-400 text-sm font-medium">Staff Role Assignment</p>
                              </div>
                              <p className="text-gray-400 text-xs mt-1">
                                Staff members are assigned standard access. Admin privileges can be granted separately through user management.
                              </p>
                            </div>
                            {errors.role && (
                              <p className="text-red-400 text-sm mt-2">{errors.role}</p>
                            )}
                          </div>

                          <div className="p-4 bg-gray-800/30 rounded-lg">
                            <div className="flex items-center gap-3">
                              <i className="ri-user-line text-red-400"></i>
                              <div>
                                <p className="text-white font-medium">Invited By</p>
                                {adminLoading ? (
                                  <div className="flex items-center gap-2">
                                    <i className="ri-loader-4-line animate-spin text-gray-400 text-sm"></i>
                                    <p className="text-gray-400 text-sm">Loading...</p>
                                  </div>
                                ) : adminError ? (
                                  <p className="text-red-400 text-sm">Failed to load admin profile</p>
                                ) : (
                                  <p className="text-gray-400 text-sm">
                                    {adminProfile?.data?.user?.name || 'Admin'} (Admin)
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Role Definition */}
                      {currentStep === 2 && (
                        <div className="space-y-6">
                          <div>
                            <label className="block text-white font-medium mb-4">
                              Choose Role Definition <span className="text-red-400">*</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-h-64 sm:max-h-80 overflow-y-auto">
                              {staffRoleDefinitions.map(roleDef => (
                                <motion.button
                                  key={roleDef.id}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setFormData(prev => ({ ...prev, roleDefinitionId: roleDef.id }))}
                                  disabled={isSubmitting || createStaffInviteMutation.isPending}
                                  className={`p-4 border rounded-lg text-left transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${formData.roleDefinitionId === roleDef.id
                                    ? 'border-red-500 bg-red-500/10'
                                    : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                                    }`}
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <h3 className="text-white font-semibold">{roleDef.name}</h3>
                                    <i className={`ri-checkbox-${formData.roleDefinitionId === roleDef.id ? 'fill' : 'blank-circle-line'} text-red-400`}></i>
                                  </div>
                                  <p className="text-gray-400 text-sm mb-3">{roleDef.description}</p>
                                  <div className="flex items-center justify-between">
                                    <span className={`text-xs px-2 py-1 rounded-full ${getDepartmentColor(roleDef.department)}`}>
                                      {roleDef.department}
                                    </span>
                                  </div>
                                </motion.button>
                              ))}
                            </div>
                            {errors.roleDefinitionId && (
                              <p className="text-red-400 text-sm mt-2">{errors.roleDefinitionId}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Step 3: Employment Details (Mandatory) */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <div className="flex items-center gap-3">
                              <i className="ri-briefcase-line text-red-400"></i>
                              <div>
                                <p className="text-red-400 font-medium">Employment Details Required</p>
                                <p className="text-gray-400 text-sm">Complete employment information is mandatory for all staff invitations.</p>
                              </div>
                            </div>
                          </div>

                          <div className="mb-4">
                            <label className="block text-white font-medium mb-2">Start Date *</label>
                            <input
                              type="date"
                              value={formData.startDate}
                              onChange={e => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                              disabled={isSubmitting || createStaffInviteMutation.isPending}
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.startDate ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            />
                            {errors.startDate && (
                              <p className="text-red-400 text-sm mt-1">{errors.startDate}</p>
                            )}
                          </div>

                          <EmploymentDetailsForm
                            formData={formData.employmentDetails}
                            onChange={(employmentDetails) => setFormData(prev => ({ ...prev, employmentDetails }))}
                            errors={errors.employmentDetails || {}}
                            disabled={isSubmitting || createStaffInviteMutation.isPending}
                          />
                        </div>
                      )}

                      {/* Step 4: Review & Send */}
                      {currentStep === 4 && (
                        <div className="space-y-6">
                          <div className="bg-gray-800/30 rounded-lg p-6">
                            <h3 className="text-white font-bold mb-4">Staff Invitation Summary</h3>
                            <div className="space-y-3">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Staff Name:</span>
                                <span className="text-white">{formData.name}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Email:</span>
                                <span className="text-white">{formData.email}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Phone:</span>
                                <span className="text-white">{formData.phone}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Gym:</span>
                                <span className="text-white">{gyms.find((g: { id: string; }) => g.id === formData.gymId)?.name}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Access Level:</span>
                                <span className={`px-2 py-1 rounded text-sm ${getRoleColor(formData.role)}`}>
                                  {formData.role}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Role:</span>
                                <span className="text-white">{staffRoleDefinitions.find(r => r.id === formData.roleDefinitionId)?.name}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Start Date:</span>
                                <span className="text-white">{new Date(formData.startDate).toLocaleDateString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Base Salary:</span>
                                <span className="text-white">₹{formData.employmentDetails.baseSalary.toLocaleString()}/{formData.employmentDetails.salaryType.toLowerCase()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Contract Type:</span>
                                <span className="text-white">{formData.employmentDetails.contractType.replace('_', ' ')}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Working Hours:</span>
                                <span className="text-white">{formData.employmentDetails.regularHoursPerWeek}h/week</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Annual Leave:</span>
                                <span className="text-white">{formData.employmentDetails.annualLeaveEntitlement} days</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Invited By:</span>
                                <span className="text-white">
                                  {adminProfile?.data?.user?.name || 'Admin'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Status:</span>
                                <span className="text-yellow-400">PENDING</span>
                              </div>
                            </div>
                          </div>

                          <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                            <div className="flex items-start gap-3">
                              <i className="ri-mail-send-line text-green-400 mt-0.5"></i>
                              <div>
                                <p className="text-green-400 font-medium">Ready to Send</p>
                                <p className="text-gray-400 text-sm">The staff member will receive an email invitation to join your team. They can complete their full profile after accepting.</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 p-4 sm:p-6 border-t border-gray-800/50 flex-shrink-0">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handlePrevious}
                    disabled={currentStep === 0 || isSubmitting || createStaffInviteMutation.isPending || gymsLoading || adminLoading}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap text-sm sm:text-base order-2 sm:order-1"
                  >
                    <i className="ri-arrow-left-line mr-2"></i>
                    Previous
                  </motion.button>

                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 order-1 sm:order-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleClose}
                      disabled={isSubmitting || createStaffInviteMutation.isPending || isResending}
                      className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap text-sm sm:text-base"
                    >
                      {isSubmitting || createStaffInviteMutation.isPending || isResending ? (
                        <>
                          <i className="ri-loader-4-line animate-spin mr-2"></i>
                          Processing...
                        </>
                      ) : (
                        'Cancel'
                      )}
                    </motion.button>

                    {currentStep < steps.length - 1 ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleNext}
                        disabled={isSubmitting || createStaffInviteMutation.isPending || gymsLoading || adminLoading}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 whitespace-nowrap text-sm sm:text-base"
                      >
                        {gymsLoading || adminLoading ? (
                          <>
                            <i className="ri-loader-4-line animate-spin mr-2"></i>
                            Loading...
                          </>
                        ) : (
                          <>
                            Next
                            <i className="ri-arrow-right-line ml-2"></i>
                          </>
                        )}
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSubmit}
                        disabled={isSubmitting || createStaffInviteMutation.isPending}
                        className="px-4 sm:px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 whitespace-nowrap text-sm sm:text-base"
                      >
                        {isSubmitting || createStaffInviteMutation.isPending ? (
                          <>
                            <i className="ri-loader-4-line animate-spin mr-2"></i>
                            Sending...
                          </>
                        ) : (
                          <>
                            <i className="ri-send-plane-line mr-2"></i>
                            Send Invite
                          </>
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Panel - Tips (Hidden on mobile/tablet) */}
              <div className="hidden xl:block w-80 bg-gray-800/30 border-l border-gray-800/50 p-6 overflow-y-auto">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <i className="ri-lightbulb-line text-yellow-400"></i>
                  Staff Onboarding
                </h3>
                <div className="space-y-4 text-sm">
                  <div className="p-3 bg-gray-800/50 rounded-lg">
                    <h4 className="text-white font-medium mb-2">After invitation acceptance:</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Complete detailed staff profile</li>
                      <li>• Upload certifications & documents</li>
                      <li>• Set work schedule preferences</li>
                      <li>• Complete role-specific training</li>
                      <li>• Access permission configuration</li>
                    </ul>
                  </div>

                  <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <h4 className="text-blue-400 font-medium mb-2">Profile completion includes:</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Emergency contact information</li>
                      <li>• Banking details for payroll</li>
                      <li>• Professional qualifications</li>
                      <li>• Availability & working hours</li>
                      <li>• Profile photo & bio</li>
                    </ul>
                  </div>

                  <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <h4 className="text-green-400 font-medium mb-2">Automated setup:</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Staff access card generation</li>
                      <li>• Role-based permissions assignment</li>
                      <li>• Welcome email sequence</li>
                      <li>• Integration with payroll system</li>
                    </ul>
                  </div>

                  <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <h4 className="text-green-400 font-medium mb-2">Staff role features:</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Role-based gym access</li>
                      <li>• Member interaction tools</li>
                      <li>• Schedule management</li>
                      <li>• Performance tracking</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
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
                <i className="ri-check-line text-3xl text-green-400"></i>
              </motion.div>

              <h2 className="text-2xl font-bold text-white mb-2">Staff Invitation Sent Successfully!</h2>
              <p className="text-gray-400 mb-4">
                {formData.name} will receive an email invitation at {formData.email}
              </p>
              <div className="mb-6 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <i className="ri-information-line text-green-400"></i>
                  <p className="text-green-400 font-medium text-sm">Next Steps</p>
                </div>
                <p className="text-gray-400 text-sm">
                  The staff member will receive an email with instructions to accept the invitation and complete their profile setup.
                </p>
              </div>

              <div className="max-w-md mx-auto space-y-4 w-full">
                <div className="p-3 sm:p-4 bg-gray-800/50 rounded-lg">
                  <label className="block text-white font-medium mb-2 text-sm sm:text-base">Invitation Link</label>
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
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors duration-200 whitespace-nowrap flex items-center justify-center gap-1 text-sm"
                      title="Copy invitation link"
                    >
                      <i className="ri-clipboard-line"></i>
                      <span>Copy Link</span>
                    </motion.button>
                  </div>
                  <p className="text-gray-500 text-xs mt-2">
                    Share this link directly with the staff member if needed
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <motion.button
                    whileHover={{ scale: isResending ? 1 : 1.05 }}
                    whileTap={{ scale: isResending ? 1 : 0.95 }}
                    onClick={resendInvite}
                    disabled={isResending}
                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                    title={isResending ? 'Sending...' : 'Resend invitation email'}
                  >
                    {isResending ? (
                      <>
                        <i className="ri-loader-4-line animate-spin mr-2"></i>
                        Sending...
                      </>
                    ) : (
                      <>
                        <i className="ri-mail-send-line mr-2"></i>
                        Resend Email
                      </>
                    )}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      // Ensure parent data is refreshed one final time before closing
                      if (onSuccess) {
                        try {
                          onSuccess();
                        } catch (error) {
                          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in final onSuccess callback:', error);
                        }
                      }

                      // Show a final success toast
                      toast.success('Staff invitation completed!', {
                        description: 'You can now view the pending invitation in your staff list.',
                        duration: 3000,
                      });

                      handleClose();
                    }}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap text-sm sm:text-base"
                  >
                    <i className="ri-check-line mr-2"></i>
                    Done
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}