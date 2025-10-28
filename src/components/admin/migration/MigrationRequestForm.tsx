'use client';

import { usePersistentFormData } from '@/hooks/usePersistentFormData';
import { FormErrors, MigrationData, MigrationRequestFormProps } from '@/types/migration';
import { useState } from 'react';

interface ExtendedMigrationRequestFormProps extends MigrationRequestFormProps {
  initialData?: MigrationData | null;
  gymId: string;
}

export default function MigrationRequestForm({
  onSubmit,
  initialData,
  gymId
}: ExtendedMigrationRequestFormProps) {
  const defaultFormData: MigrationData = {
    title: '',
    previousSoftware: '',
    memberCount: '',
    planCount: '',
    urgency: 'medium',
    dataDescription: '',
    additionalNotes: ''
  };

  // Use persistent form data with gym-specific storage key
  const { formData, updateField, clearFormData } = usePersistentFormData(
    `migration-form-${gymId}`,
    initialData || defaultFormData,
    500 // Auto-save every 500ms for better UX
  );

  const [errors, setErrors] = useState<FormErrors>({});

  const softwareOptions = [
    'Club OS',
    'Mindbody',
    'Zen Planner',
    'Glofox',
    'Perfect Gym',
    'FitSW',
    'TeamUp',
    'GymMaster',
    'RhinoFit',
    'Wodify',
    'Custom Excel/Sheets',
    'Other'
  ];

  const urgencyOptions = [
    { value: 'low', label: 'Low Priority', description: '30+ days', color: 'green' },
    { value: 'medium', label: 'Medium Priority', description: '14-30 days', color: 'yellow' },
    { value: 'high', label: 'High Priority', description: '7-14 days', color: 'orange' },
    { value: 'urgent', label: 'Urgent', description: 'Within 7 days', color: 'red' }
  ];

  const handleInputChange = (field: keyof MigrationData, value: string) => {
    updateField(field, value);
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) newErrors.title = 'Migration title is required';
    if (!formData.previousSoftware) newErrors.previousSoftware = 'Previous software is required';
    if (!formData.memberCount.trim()) newErrors.memberCount = 'Member count is required';
    if (!formData.planCount.trim()) newErrors.planCount = 'Plan count is required';
    if (!formData.dataDescription.trim()) newErrors.dataDescription = 'Data description is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
      // Clear form data from localStorage after successful submission
      clearFormData();
    }
  };

  return (
    <div className="p-4 lg:p-8">
      <header className="mb-6 lg:mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-semibold text-white mb-2">Migration Request Details</h2>
            <p className="text-gray-400 text-sm lg:text-base">Provide information about your current gym management system and migration requirements.</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-800/50 px-3 py-2 rounded-lg">
            <i className="ri-save-line text-green-400" aria-hidden="true"></i>
            <span>Auto-saving</span>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6 lg:space-y-8" noValidate>
        {/* Migration Title */}
        <div className="space-y-2">
          <label htmlFor="migration-title" className="block text-sm font-medium text-gray-300">
            Migration Title <span className="text-red-400" aria-label="required">*</span>
          </label>
          <input
            id="migration-title"
            type="text"
            value={formData.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            placeholder="e.g., FitZone Gym Data Migration"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.title
              ? 'border-red-500 focus:ring-red-500/50 bg-red-500/5'
              : 'border-gray-700 focus:ring-red-500/50 hover:border-gray-600'
              }`}
          />
          {errors.title && (
            <p id="title-error" className="text-sm text-red-400 flex items-center gap-1" role="alert">
              <i className="ri-error-warning-line" aria-hidden="true"></i>
              {errors.title}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Previous Software */}
          <div className="space-y-2">
            <label htmlFor="previous-software" className="block text-sm font-medium text-gray-300">
              Previous Software <span className="text-red-400" aria-label="required">*</span>
            </label>
            <div className="relative">
              <select
                id="previous-software"
                value={formData.previousSoftware}
                onChange={(e) => handleInputChange('previousSoftware', e.target.value)}
                aria-invalid={!!errors.previousSoftware}
                aria-describedby={errors.previousSoftware ? "software-error" : undefined}
                className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:outline-none focus:ring-2 pr-10 transition-all duration-200 appearance-none ${errors.previousSoftware
                  ? 'border-red-500 focus:ring-red-500/50 bg-red-500/5'
                  : 'border-gray-700 focus:ring-red-500/50 hover:border-gray-600'
                  }`}
              >
                <option value="">Select previous software</option>
                {softwareOptions.map(software => (
                  <option key={software} value={software}>{software}</option>
                ))}
              </select>
              <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true"></i>
            </div>
            {errors.previousSoftware && (
              <p id="software-error" className="text-sm text-red-400 flex items-center gap-1" role="alert">
                <i className="ri-error-warning-line" aria-hidden="true"></i>
                {errors.previousSoftware}
              </p>
            )}
          </div>

          {/* Urgency Level */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              Migration Urgency
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {urgencyOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleInputChange('urgency', option.value)}
                  aria-pressed={formData.urgency === option.value}
                  className={`p-3 rounded-lg border text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${formData.urgency === option.value
                    ? `border-${option.color}-500 bg-${option.color}-500/10 focus:ring-${option.color}-500/50`
                    : 'border-gray-700 bg-gray-800 hover:border-gray-600 focus:ring-gray-500/50'
                    }`}
                >
                  <div className={`text-sm font-medium ${formData.urgency === option.value ? `text-${option.color}-400` : 'text-white'
                    }`}>
                    {option.label}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{option.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Member Count */}
          <div className="space-y-2">
            <label htmlFor="member-count" className="block text-sm font-medium text-gray-300">
              Estimated Member Count <span className="text-red-400" aria-label="required">*</span>
            </label>
            <input
              id="member-count"
              type="number"
              value={formData.memberCount}
              onChange={(e) => handleInputChange('memberCount', e.target.value)}
              placeholder="e.g., 250"
              min="1"
              aria-invalid={!!errors.memberCount}
              aria-describedby={errors.memberCount ? "member-count-error" : undefined}
              className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.memberCount
                ? 'border-red-500 focus:ring-red-500/50 bg-red-500/5'
                : 'border-gray-700 focus:ring-red-500/50 hover:border-gray-600'
                }`}
            />
            {errors.memberCount && (
              <p id="member-count-error" className="text-sm text-red-400 flex items-center gap-1" role="alert">
                <i className="ri-error-warning-line" aria-hidden="true"></i>
                {errors.memberCount}
              </p>
            )}
          </div>

          {/* Plan Count */}
          <div className="space-y-2">
            <label htmlFor="plan-count" className="block text-sm font-medium text-gray-300">
              Number of Membership Plans <span className="text-red-400" aria-label="required">*</span>
            </label>
            <input
              id="plan-count"
              type="number"
              value={formData.planCount}
              onChange={(e) => handleInputChange('planCount', e.target.value)}
              placeholder="e.g., 5"
              min="1"
              aria-invalid={!!errors.planCount}
              aria-describedby={errors.planCount ? "plan-count-error" : undefined}
              className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.planCount
                ? 'border-red-500 focus:ring-red-500/50 bg-red-500/5'
                : 'border-gray-700 focus:ring-red-500/50 hover:border-gray-600'
                }`}
            />
            {errors.planCount && (
              <p id="plan-count-error" className="text-sm text-red-400 flex items-center gap-1" role="alert">
                <i className="ri-error-warning-line" aria-hidden="true"></i>
                {errors.planCount}
              </p>
            )}
          </div>
        </div>

        {/* Data Description */}
        <div className="space-y-2">
          <label htmlFor="data-description" className="block text-sm font-medium text-gray-300">
            Data to be Migrated <span className="text-red-400" aria-label="required">*</span>
          </label>
          <textarea
            id="data-description"
            value={formData.dataDescription}
            onChange={(e) => handleInputChange('dataDescription', e.target.value)}
            rows={4}
            placeholder="Describe the types of data you need to migrate (members, plans, payments, attendance records, etc.)"
            aria-invalid={!!errors.dataDescription}
            aria-describedby={errors.dataDescription ? "data-description-error" : "data-description-count"}
            className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 resize-none transition-all duration-200 ${errors.dataDescription
              ? 'border-red-500 focus:ring-red-500/50 bg-red-500/5'
              : 'border-gray-700 focus:ring-red-500/50 hover:border-gray-600'
              }`}
            maxLength={500}
          />
          <div className="flex justify-between items-start gap-2">
            {errors.dataDescription ? (
              <p id="data-description-error" className="text-sm text-red-400 flex items-center gap-1 flex-1" role="alert">
                <i className="ri-error-warning-line" aria-hidden="true"></i>
                {errors.dataDescription}
              </p>
            ) : (
              <div className="flex-1"></div>
            )}
            <p id="data-description-count" className="text-xs text-gray-500 flex-shrink-0">
              {formData.dataDescription.length}/500
            </p>
          </div>
        </div>

        {/* Additional Notes */}
        <div className="space-y-2">
          <label htmlFor="additional-notes" className="block text-sm font-medium text-gray-300">
            Additional Notes
          </label>
          <textarea
            id="additional-notes"
            value={formData.additionalNotes}
            onChange={(e) => handleInputChange('additionalNotes', e.target.value)}
            rows={3}
            placeholder="Any additional requirements, deadlines, or special considerations..."
            aria-describedby="additional-notes-count"
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 resize-none transition-all duration-200"
            maxLength={500}
          />
          <p id="additional-notes-count" className="text-xs text-gray-500 text-right">
            {formData.additionalNotes.length}/500
          </p>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-6 lg:pt-8 border-t border-gray-800">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue to File Upload
            <i className="ri-arrow-right-line" aria-hidden="true"></i>
          </button>
        </div>
      </form>
    </div>
  );
}