'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface InviteStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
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
}

interface ValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  gymId?: string;
  role?: string;
  roleDefinitionId?: string;
  salary?: string;
}

export default function InviteStaffModal({ isOpen, onClose }: InviteStaffModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    gymId: '',
    role: 'STAFF',
    roleDefinitionId: '',
    startDate: new Date().toISOString().split('T')[0] || '',
    salary: 0,
    includeEmploymentDetails: false
  });

  // Mock data - would come from API
  const gyms = [
    { id: '1', name: 'Downtown Fitness Center', location: 'Downtown' },
    { id: '2', name: 'Northside Athletic Club', location: 'Northside' },
    { id: '3', name: 'Elite Performance Gym', location: 'Business District' }
  ];

  const staffRoleDefinitions = [
    { id: '1', name: 'Personal Trainer', description: 'Provides one-on-one fitness training', department: 'Fitness' },
    { id: '2', name: 'Group Fitness Instructor', description: 'Leads group fitness classes', department: 'Fitness' },
    { id: '3', name: 'Front Desk Associate', description: 'Handles reception and member services', department: 'Operations' },
    { id: '4', name: 'Gym Manager', description: 'Oversees daily gym operations', department: 'Management' },
    { id: '5', name: 'Nutritionist', description: 'Provides dietary guidance and meal planning', department: 'Health' },
    { id: '6', name: 'Maintenance Technician', description: 'Equipment maintenance and facility upkeep', department: 'Operations' },
    { id: '7', name: 'Sales Associate', description: 'Handles membership sales and renewals', department: 'Sales' },
    { id: '8', name: 'Physiotherapist', description: 'Provides injury rehabilitation services', department: 'Health' }
  ];

  const steps = [
    { id: 'contact', title: 'Contact Details', icon: 'ri-user-line' },
    { id: 'assignment', title: 'Assignment', icon: 'ri-building-line' },
    { id: 'role', title: 'Role Definition', icon: 'ri-user-star-line' },
    { id: 'employment', title: 'Employment', icon: 'ri-briefcase-line' },
    { id: 'review', title: 'Review & Send', icon: 'ri-send-plane-line' }
  ];

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
      setIsSuccess(false);
      setErrors({});
      setFormData({
        name: '',
        email: '',
        phone: '',
        gymId: '',
        role: 'STAFF',
        roleDefinitionId: '',
        startDate: new Date().toISOString().split('T')[0] || '',
        salary: 0,
        includeEmploymentDetails: false
      });
    }
  }, [isOpen]);

  const validateStep = (step: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (step) {
      case 0: // Contact
        if (!formData.name.trim()) newErrors.name = 'Name is required';
        if (!formData.email.trim()) {
          newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
          newErrors.email = 'Please enter a valid email';
        }
        if (!formData.phone.trim()) {
          newErrors.phone = 'Phone is required';
        } else if (!/^[\+]?[1-9][\d]{0,15}$/.test(formData.phone.replace(/[\s\-\(\)]/g, ''))) {
          newErrors.phone = 'Please enter a valid phone number';
        }
        break;
      case 1: // Assignment
        if (!formData.gymId) newErrors.gymId = 'Please select a gym';
        if (!formData.role) newErrors.role = 'Please select a role';
        break;
      case 2: // Role Definition
        if (!formData.roleDefinitionId) newErrors.roleDefinitionId = 'Please select a role definition';
        break;
      case 3: // Employment
        if (formData.includeEmploymentDetails && formData.salary <= 0) {
          newErrors.salary = 'Salary must be greater than 0';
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

    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Mock success response
      setInviteLink(`https://repset.com/staff/accept?token=staff123xyz`);
      setIsSuccess(true);
    } catch (error) {
      console.error('Failed to send staff invite:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
  };

  const resendInvite = () => {
    console.log('Resending staff invite...');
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
        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-6xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-2xl shadow-2xl overflow-hidden"
        >
          {!isSuccess ? (
            <div className="flex h-full">
              {/* Left Panel - Form */}
              <div className="flex-1 flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-1">Invite Staff Member</h2>
                    <p className="text-gray-400 text-sm">Send invitation to join your team</p>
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

                {/* Progress Steps */}
                <div className="px-6 py-4 border-b border-gray-800/50">
                  <div className="flex items-center justify-between">
                    {steps.map((step, index) => (
                      <div key={step.id} className="flex items-center">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 ${index <= currentStep
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'border-gray-600 text-gray-500'
                          }`}>
                          <i className={`${step.icon} text-lg`}></i>
                        </div>
                        {index < steps.length - 1 && (
                          <div className={`w-8 sm:w-16 h-0.5 mx-2 transition-all duration-300 ${index < currentStep ? 'bg-red-500' : 'bg-gray-600'
                            }`}></div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-center">
                    <h3 className="text-white font-semibold">{steps[currentStep]?.title || 'Step'}</h3>
                  </div>
                </div>

                {/* Form Content */}
                <div className="flex-1 p-6 overflow-y-auto">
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
                              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Enter staff member's full name"
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.name ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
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
                              onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                              placeholder="staff@example.com"
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.email ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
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
                              onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                              placeholder="+91 9876543210"
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.phone ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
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
                            <select
                              value={formData.gymId}
                              onChange={e => setFormData(prev => ({ ...prev, gymId: e.target.value }))}
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8 ${errors.gymId ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            >
                              <option value="">Choose a gym location</option>
                              {gyms.map(gym => (
                                <option key={gym.id} value={gym.id}>
                                  {gym.name} - {gym.location}
                                </option>
                              ))}
                            </select>
                            {errors.gymId && (
                              <p className="text-red-400 text-sm mt-1">{errors.gymId}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-3">
                              Access Level <span className="text-red-400">*</span>
                            </label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {['STAFF', 'ADMIN'].map(role => (
                                <motion.button
                                  key={role}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setFormData(prev => ({ ...prev, role: role as 'STAFF' | 'ADMIN' }))}
                                  className={`p-4 border rounded-lg text-left transition-all duration-200 ${formData.role === role
                                    ? role === 'ADMIN'
                                      ? 'border-purple-500 bg-purple-500/10'
                                      : 'border-blue-500 bg-blue-500/10'
                                    : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                                    }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-white font-semibold flex items-center gap-2">
                                      <i className={`${role === 'ADMIN' ? 'ri-admin-line' : 'ri-user-line'} ${formData.role === role
                                        ? role === 'ADMIN' ? 'text-purple-400' : 'text-blue-400'
                                        : 'text-gray-400'
                                        }`}></i>
                                      {role}
                                    </h3>
                                    <i className={`ri-checkbox-${formData.role === role ? 'fill' : 'blank-circle-line'} ${role === 'ADMIN' ? 'text-purple-400' : 'text-blue-400'
                                      }`}></i>
                                  </div>
                                  <p className="text-gray-400 text-sm">
                                    {role === 'ADMIN'
                                      ? 'Full access to gym management and settings'
                                      : 'Standard staff access with role-based permissions'
                                    }
                                  </p>
                                </motion.button>
                              ))}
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
                                <p className="text-gray-400 text-sm">Alex Thompson (Super Admin)</p>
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
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                              {staffRoleDefinitions.map(roleDef => (
                                <motion.button
                                  key={roleDef.id}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setFormData(prev => ({ ...prev, roleDefinitionId: roleDef.id }))}
                                  className={`p-4 border rounded-lg text-left transition-all duration-200 ${formData.roleDefinitionId === roleDef.id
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

                      {/* Step 3: Employment Details */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                            <div>
                              <h3 className="text-white font-semibold">Include Employment Details</h3>
                              <p className="text-gray-400 text-sm">Add salary and start date or complete later</p>
                            </div>
                            <button
                              onClick={() => setFormData(prev => ({ ...prev, includeEmploymentDetails: !prev.includeEmploymentDetails }))}
                              className={`relative w-12 h-6 rounded-full transition-all duration-200 ${formData.includeEmploymentDetails ? 'bg-red-500' : 'bg-gray-600'
                                }`}
                            >
                              <motion.div
                                animate={{ x: formData.includeEmploymentDetails ? 24 : 0 }}
                                className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                              />
                            </button>
                          </div>

                          {formData.includeEmploymentDetails && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="space-y-4"
                            >
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-white font-medium mb-2">Start Date</label>
                                  <input
                                    type="date"
                                    value={formData.startDate}
                                    onChange={e => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="block text-white font-medium mb-2">Monthly Salary (₹)</label>
                                  <input
                                    type="number"
                                    value={formData.salary || ''}
                                    onChange={e => setFormData(prev => ({ ...prev, salary: Number(e.target.value) }))}
                                    placeholder="50000"
                                    className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.salary ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                      }`}
                                  />
                                  {errors.salary && (
                                    <p className="text-red-400 text-sm mt-1">{errors.salary}</p>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}

                          {!formData.includeEmploymentDetails && (
                            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <div className="flex items-center gap-3">
                                <i className="ri-information-line text-blue-400"></i>
                                <div>
                                  <p className="text-blue-400 font-medium">Complete Later</p>
                                  <p className="text-gray-400 text-sm">Employment details can be completed after the staff member accepts the invitation and signs in.</p>
                                </div>
                              </div>
                            </div>
                          )}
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
                                <span className="text-white">{gyms.find(g => g.id === formData.gymId)?.name}</span>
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
                              {formData.includeEmploymentDetails && (
                                <>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Start Date:</span>
                                    <span className="text-white">{new Date(formData.startDate).toLocaleDateString()}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Salary:</span>
                                    <span className="text-white">₹{formData.salary.toLocaleString()}/month</span>
                                  </div>
                                </>
                              )}
                              <div className="flex justify-between">
                                <span className="text-gray-400">Invited By:</span>
                                <span className="text-white">Alex Thompson</span>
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
                <div className="flex items-center justify-between p-6 border-t border-gray-800/50">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handlePrevious}
                    disabled={currentStep === 0 || isSubmitting}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <i className="ri-arrow-left-line mr-2"></i>
                    Previous
                  </motion.button>

                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleClose}
                      disabled={isSubmitting}
                      className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 whitespace-nowrap"
                    >
                      Cancel
                    </motion.button>

                    {currentStep < steps.length - 1 ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleNext}
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 whitespace-nowrap"
                      >
                        Next
                        <i className="ri-arrow-right-line ml-2"></i>
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 whitespace-nowrap"
                      >
                        {isSubmitting ? (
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

              {/* Right Panel - Tips */}
              <div className="w-80 bg-gray-800/30 border-l border-gray-800/50 p-6">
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

                  <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                    <h4 className="text-purple-400 font-medium mb-2">Admin privileges:</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Full gym management access</li>
                      <li>• Member & staff management</li>
                      <li>• Financial reports & analytics</li>
                      <li>• System settings configuration</li>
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
              className="p-8 text-center"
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
              <p className="text-gray-400 mb-8">
                {formData.name} will receive an email invitation at {formData.email}
              </p>

              <div className="max-w-md mx-auto space-y-4">
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <label className="block text-white font-medium mb-2">Invitation Link</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={copyInviteLink}
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors duration-200 whitespace-nowrap"
                    >
                      <i className="ri-clipboard-line"></i>
                    </motion.button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={resendInvite}
                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
                  >
                    <i className="ri-mail-send-line mr-2"></i>
                    Resend Email
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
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