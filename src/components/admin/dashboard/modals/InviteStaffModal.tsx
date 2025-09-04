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

export default function InviteStaffModal({ isOpen, onClose }: InviteStaffModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    gymId: '',
    role: 'STAFF',
    roleDefinitionId: '',
    startDate: new Date().toISOString().split('T')[0] || "",
    salary: 0,
    includeEmploymentDetails: false
  });

  const gyms = [
    { id: '1', name: 'Downtown Fitness Center', location: 'Downtown' },
    { id: '2', name: 'Northside Athletic Club', location: 'Northside' },
    { id: '3', name: 'Elite Performance Gym', location: 'Business District' }
  ];

  const staffRoleDefinitions = [
    { id: '1', name: 'Personal Trainer', description: 'Provides one-on-one fitness training', department: 'Fitness' },
    { id: '2', name: 'Group Fitness Instructor', description: 'Leads group fitness classes', department: 'Fitness' },
    { id: '3', name: 'Front Desk Associate', description: 'Handles reception and member services', department: 'Operations' },
    { id: '4', name: 'Gym Manager', description: 'Oversees daily gym operations', department: 'Management' }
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
      setFormData({
        name: '',
        email: '',
        phone: '',
        gymId: '',
        role: 'STAFF',
        roleDefinitionId: '',
        startDate: new Date().toISOString().split('T')[0] || "",
        salary: 0,
        includeEmploymentDetails: false
      });
      
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    } else {
      // Restore body scroll when modal is closed
      document.body.style.overflow = 'unset';
    }

    // Cleanup function to restore scroll on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (event.key === 'Escape') {
        handleClose();
      } else if (event.key === 'ArrowRight' && currentStep < steps.length - 1) {
        handleNext();
      } else if (event.key === 'ArrowLeft' && currentStep > 0) {
        handlePrevious();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep]);

  const handleNext = () => {
    setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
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
          className="w-full max-w-7xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-staff-title"
          aria-describedby="invite-staff-description"
        >
          {!isSuccess ? (
            <div className="flex flex-col lg:flex-row h-full">
              {/* Left Panel - Form */}
              <div className="flex-1 flex flex-col min-h-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                  <div>
                    <h2 id="invite-staff-title" className="text-xl sm:text-2xl font-bold text-white mb-1">Invite Staff Member</h2>
                    <p id="invite-staff-description" className="text-gray-400 text-xs sm:text-sm">Send invitation to join your team</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 flex-shrink-0"
                  >
                    <i className="ri-close-line text-lg sm:text-xl"></i>
                  </motion.button>
                </div>

                {/* Progress Steps */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-800/50 flex-shrink-0">
                  <div className="flex items-center justify-between overflow-x-auto pb-2">
                    {steps.map((step, index) => (
                      <div key={step.id} className="flex items-center flex-shrink-0">
                        <div className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all duration-300 ${
                          index <= currentStep 
                            ? 'bg-red-500 border-red-500 text-white' 
                            : 'border-gray-600 text-gray-500'
                        }`}>
                          <i className={`${step.icon} text-sm sm:text-lg`}></i>
                        </div>
                        {index < steps.length - 1 && (
                          <div className={`w-4 sm:w-8 md:w-16 h-0.5 mx-1 sm:mx-2 transition-all duration-300 ${
                            index < currentStep ? 'bg-red-500' : 'bg-gray-600'
                          }`}></div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 sm:mt-3 text-center">
                    <h3 className="text-white font-semibold text-sm sm:text-base">{steps[currentStep]?.title}</h3>
                  </div>
                </div>

                {/* Form Content */}
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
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
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm focus:border-red-500"
                            />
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
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm focus:border-red-500"
                            />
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
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm focus:border-red-500"
                            />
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
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8 focus:border-red-500"
                            >
                              <option value="">Choose a gym location</option>
                              {gyms.map(gym => (
                                <option key={gym.id} value={gym.id}>
                                  {gym.name} - {gym.location}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-3">
                              Access Level <span className="text-red-400">*</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                              {['STAFF', 'ADMIN'].map(role => (
                                <motion.button
                                  key={role}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setFormData(prev => ({ ...prev, role: role as 'STAFF' | 'ADMIN' }))}
                                  className={`p-3 sm:p-4 border rounded-lg text-left transition-all duration-200 ${
                                    formData.role === role
                                      ? role === 'ADMIN' 
                                        ? 'border-purple-500 bg-purple-500/10'
                                        : 'border-blue-500 bg-blue-500/10'
                                      : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-white font-semibold flex items-center gap-2 text-sm sm:text-base">
                                      <i className={`${role === 'ADMIN' ? 'ri-admin-line' : 'ri-user-line'} ${
                                        formData.role === role 
                                          ? role === 'ADMIN' ? 'text-purple-400' : 'text-blue-400'
                                          : 'text-gray-400'
                                      }`}></i>
                                      {role}
                                    </h3>
                                    <i className={`ri-checkbox-${formData.role === role ? 'fill' : 'blank-circle-line'} ${
                                      role === 'ADMIN' ? 'text-purple-400' : 'text-blue-400'
                                    }`}></i>
                                  </div>
                                  <p className="text-gray-400 text-xs sm:text-sm">
                                    {role === 'ADMIN' 
                                      ? 'Full access to gym management and settings'
                                      : 'Standard staff access with role-based permissions'
                                    }
                                  </p>
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Additional steps would be implemented similarly */}
                      {currentStep > 1 && (
                        <div className="text-center py-12">
                          <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i className="ri-settings-3-line text-2xl text-gray-400"></i>
                          </div>
                          <h3 className="text-white font-semibold mb-2">Step {currentStep + 1} Content</h3>
                          <p className="text-gray-400">This step would contain the full form implementation</p>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-6 border-t border-gray-800/50 gap-3 sm:gap-0 flex-shrink-0">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handlePrevious}
                    disabled={currentStep === 0 || isSubmitting}
                    className="w-full sm:w-auto px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm order-2 sm:order-1"
                  >
                    <i className="ri-arrow-left-line mr-2"></i>
                    Previous
                  </motion.button>

                  <div className="flex gap-2 sm:gap-3 w-full sm:w-auto order-1 sm:order-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleClose}
                      disabled={isSubmitting}
                      className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                    >
                      Cancel
                    </motion.button>

                    {currentStep < steps.length - 1 ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleNext}
                        disabled={isSubmitting}
                        className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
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
                        className="flex-1 sm:flex-none px-4 sm:px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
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
              <div className="hidden lg:block w-80 bg-gray-800/30 border-l border-gray-800/50 p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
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
              <p className="text-gray-400 mb-8">{formData.name} will receive an email invitation at {formData.email}</p>
              
              <div className="flex gap-3 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
                >
                  <i className="ri-mail-send-line mr-2"></i>
                  Resend Email
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClose}
                  className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                >
                  <i className="ri-check-line mr-2"></i>
                  Done
                </motion.button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}