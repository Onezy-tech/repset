'use client';

import {
  ContractType,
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
  roleDefinitionId: string;
  salary: number;
  workDays: string[];
  shiftType: ShiftType;
}

interface ValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  gymId?: string;
  roleDefinitionId?: string;
  salary?: string;
  workDays?: string;
  shiftType?: string;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function InviteStaffModal({ isOpen, onClose, onSuccess }: InviteStaffModalProps) {
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [adminProfileId, setAdminProfileId] = useState<string>('');

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    gymId: '',
    roleDefinitionId: '',
    salary: 0,
    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    shiftType: ShiftType.FIXED,
  });

  // Fetch user's gyms
  const { data: gymsData, isLoading: gymsLoading } =
    api.gym.my.getMyGyms.useQuery(undefined, { enabled: isOpen && !!user });

  // Get admin profile
  const { data: adminProfile } =
    api.user.getAdminProfile.useQuery(undefined, {
      enabled: isOpen && !!user,
    });

  const gyms = gymsData?.data ?? [];

  useEffect(() => {
    if (isOpen) {
      resetFormState();
    }
  }, [isOpen]);

  useEffect(() => {
    if (adminProfile?.data?.id) {
      setAdminProfileId(adminProfile.data.id);
    }
  }, [adminProfile]);

  const createStaffInviteMutation = api.gym.staffInvites.createStaffInvite.useMutation({
    onSuccess: (data: any) => {
      if (data?.success && data?.data) {
        const inviteId = data.data.id;
        const invitationUrl = `${window.location.origin}/invitations/accept/${inviteId}`;
        setInviteLink(invitationUrl);
        setIsSuccess(true);

        toast.success('Staff invitation sent successfully!', {
          description: `${formData.name} will receive an email invitation.`,
          duration: 5000,
        });

        if (onSuccess) {
          onSuccess();
        }
      }
    },
    onError: (error: any) => {
      const errorMessage = error?.message || 'Unknown error';
      toast.error('Failed to send invitation', {
        description: errorMessage,
        duration: 6000,
      });
    }
  });

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Valid email is required';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone is required';
    }

    if (!formData.gymId) {
      newErrors.gymId = 'Please select a gym';
    }

    if (!formData.roleDefinitionId) {
      newErrors.roleDefinitionId = 'Please select a staff role';
    }

    if (!formData.salary || formData.salary < 1000) {
      newErrors.salary = 'Salary must be at least ₹1,000';
    }

    if (!formData.workDays || formData.workDays.length === 0) {
      newErrors.workDays = 'Please select at least one working day';
    }

    if (!formData.shiftType) {
      newErrors.shiftType = 'Please select a shift type';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);

    try {
      if (!adminProfileId) {
        toast.error('Admin profile not loaded', {
          description: 'Please refresh the page and try again.',
        });
        return;
      }

      const staffInviteData = {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        roleType: formData.roleDefinitionId as StaffRoleType,
        department: 'General',
        startDate: new Date().toISOString().split('T')[0] || '',
        employmentDetails: {
          baseSalary: formData.salary,
          salaryType: SalaryType.MONTHLY,
          currency: 'INR',
          workingHours: {
            regularHoursPerWeek: 40,
            regularHoursPerDay: 8,
            workDays: formData.workDays,
            startTime: '09:00',
            endTime: '17:00',
          },
          shiftPattern: {
            type: formData.shiftType,
            shifts: [],
          },
          overtimeRate: 1.5,
          annualLeaveEntitlement: 21,
          sickLeaveEntitlement: 12,
          paidHolidays: [],
          deductionPolicies: [],
          benefits: [],
          contractType: ContractType.FULL_TIME,
          probationPeriod: 90,
          noticePeriod: 30,
        },
        invitedByAdminProfileId: adminProfileId,
      };

      await createStaffInviteMutation.mutateAsync(staffInviteData);
    } catch (error) {
      console.error('Failed to send staff invite:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormState = () => {
    setIsSuccess(false);
    setErrors({});
    setInviteLink('');
    setFormData({
      name: '',
      email: '',
      phone: '',
      gymId: '',
      roleDefinitionId: '',
      salary: 0,
      workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      shiftType: ShiftType.FIXED,
    });
  };

  const handleClose = () => {
    if (!isSubmitting && !createStaffInviteMutation.isPending) {
      resetFormState();
      onClose();
    }
  };

  const copyInviteLink = async () => {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
      toast.success('Invitation link copied!');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const toggleWorkDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      workDays: prev.workDays.includes(day)
        ? prev.workDays.filter(d => d !== day)
        : [...prev.workDays, day]
    }));
    if (errors.workDays) {
      setErrors(prev => ({ ...prev, workDays: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-2xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {!isSuccess ? (
            <>
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-800/50 flex-shrink-0">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-1">Invite Staff Member</h2>
                  <p className="text-gray-400 text-sm">Fill in the basic details to send invitation</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05, rotate: 90 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50"
                >
                  <i className="ri-close-line text-xl"></i>
                </motion.button>
              </div>

              {/* Form Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-6">

                  {/* Contact Information */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                      <i className="ri-user-line text-red-400"></i>
                      Contact Information
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Full Name <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, name: e.target.value }));
                            if (errors.name) setErrors(prev => ({ ...prev, name: undefined }));
                          }}
                          placeholder="Enter full name"
                          disabled={isSubmitting}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all ${errors.name ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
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
                            if (errors.phone) setErrors(prev => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="+91 9876543210"
                          disabled={isSubmitting}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all ${errors.phone ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        />
                        {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
                      </div>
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
                          if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
                        }}
                        placeholder="staff@example.com"
                        disabled={isSubmitting}
                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all ${errors.email ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                          }`}
                      />
                      {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                    </div>
                  </div>

                  {/* Branch & Role */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                      <i className="ri-building-line text-blue-400"></i>
                      Branch & Role
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Select Branch <span className="text-red-400">*</span>
                        </label>
                        <select
                          value={formData.gymId}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, gymId: e.target.value }));
                            if (errors.gymId) setErrors(prev => ({ ...prev, gymId: undefined }));
                          }}
                          disabled={gymsLoading || isSubmitting}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all ${errors.gymId ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        >
                          <option value="">Select a branch...</option>
                          {gyms.map((gym: any) => (
                            <option key={gym.id} value={gym.id}>
                              {gym.name}
                            </option>
                          ))}
                        </select>
                        {errors.gymId && <p className="text-red-400 text-xs mt-1">{errors.gymId}</p>}
                      </div>

                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
                          Staff Role <span className="text-red-400">*</span>
                        </label>
                        <select
                          value={formData.roleDefinitionId}
                          onChange={e => {
                            setFormData(prev => ({ ...prev, roleDefinitionId: e.target.value }));
                            if (errors.roleDefinitionId) setErrors(prev => ({ ...prev, roleDefinitionId: undefined }));
                          }}
                          disabled={isSubmitting}
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all ${errors.roleDefinitionId ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                            }`}
                        >
                          <option value="">Select a role...</option>
                          {Object.entries(STAFF_ROLE_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                        {errors.roleDefinitionId && <p className="text-red-400 text-xs mt-1">{errors.roleDefinitionId}</p>}
                        {formData.roleDefinitionId && STAFF_ROLE_DESCRIPTIONS[formData.roleDefinitionId as StaffRoleType] && (
                          <p className="text-gray-400 text-xs mt-2">
                            {STAFF_ROLE_DESCRIPTIONS[formData.roleDefinitionId as StaffRoleType]}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Salary */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                      <i className="ri-money-rupee-circle-line text-green-400"></i>
                      Salary
                    </h3>

                    <div>
                      <label className="block text-white font-medium mb-2 text-sm">
                        Monthly Salary (₹) <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.salary || ''}
                        onChange={e => {
                          setFormData(prev => ({ ...prev, salary: Number(e.target.value) }));
                          if (errors.salary) setErrors(prev => ({ ...prev, salary: undefined }));
                        }}
                        placeholder="Enter monthly salary"
                        disabled={isSubmitting}
                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all ${errors.salary ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                          }`}
                      />
                      {errors.salary && <p className="text-red-400 text-xs mt-1">{errors.salary}</p>}
                    </div>
                  </div>

                  {/* Working Days */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                      <i className="ri-calendar-line text-purple-400"></i>
                      Working Days
                    </h3>

                    <div>
                      <label className="block text-white font-medium mb-3 text-sm">
                        Select Working Days <span className="text-red-400">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map(day => (
                          <motion.button
                            key={day}
                            type="button"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => toggleWorkDay(day)}
                            disabled={isSubmitting}
                            className={`px-4 py-2 rounded-lg border transition-all text-sm font-medium ${formData.workDays.includes(day)
                                ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                                : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                              }`}
                          >
                            {day.substring(0, 3)}
                          </motion.button>
                        ))}
                      </div>
                      {errors.workDays && <p className="text-red-400 text-xs mt-2">{errors.workDays}</p>}
                      <p className="text-gray-500 text-xs mt-2">
                        Selected: {formData.workDays.length} day{formData.workDays.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Shift Type */}
                  <div className="space-y-4">
                    <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                      <i className="ri-time-line text-orange-400"></i>
                      Shift Type
                    </h3>

                    <div>
                      <label className="block text-white font-medium mb-2 text-sm">
                        Select Shift <span className="text-red-400">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries({
                          [ShiftType.FIXED]: 'Fixed Schedule',
                          [ShiftType.ROTATING]: 'Rotating Shifts',
                          [ShiftType.FLEXIBLE]: 'Flexible Hours',
                          [ShiftType.DAY_SHIFT]: 'Day Shift'
                        }).map(([key, label]) => (
                          <motion.button
                            key={key}
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              setFormData(prev => ({ ...prev, shiftType: key as ShiftType }));
                              if (errors.shiftType) setErrors(prev => ({ ...prev, shiftType: undefined }));
                            }}
                            disabled={isSubmitting}
                            className={`px-4 py-3 rounded-lg border transition-all text-sm font-medium ${formData.shiftType === key
                                ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                                : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                              }`}
                          >
                            {label}
                          </motion.button>
                        ))}
                      </div>
                      {errors.shiftType && <p className="text-red-400 text-xs mt-2">{errors.shiftType}</p>}
                    </div>
                  </div>

                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-800/50 flex-shrink-0">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="px-6 py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-all disabled:opacity-50"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={isSubmitting || createStaffInviteMutation.isPending}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting || createStaffInviteMutation.isPending ? (
                    <>
                      <i className="ri-loader-4-line animate-spin"></i>
                      Sending...
                    </>
                  ) : (
                    <>
                      <i className="ri-send-plane-line"></i>
                      Send Invitation
                    </>
                  )}
                </motion.button>
              </div>
            </>
          ) : (
            /* Success State */
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-6"
              >
                <i className="ri-check-line text-4xl text-green-400"></i>
              </motion.div>

              <h3 className="text-2xl font-bold text-white mb-2">Invitation Sent!</h3>
              <p className="text-gray-400 mb-6">
                {formData.name} will receive an email with the invitation link.
              </p>

              <div className="w-full bg-gray-800/50 rounded-lg p-4 mb-6">
                <p className="text-gray-400 text-sm mb-2">Invitation Link:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inviteLink}
                    readOnly
                    className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm"
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={copyInviteLink}
                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-all"
                  >
                    <i className="ri-file-copy-line"></i>
                  </motion.button>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleClose}
                className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all"
              >
                Done
              </motion.button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
