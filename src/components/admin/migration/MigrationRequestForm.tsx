'use client';

import { FormErrors, MigrationData, MigrationRequestFormProps } from '@/types/migration';
import { useState } from 'react';

export default function MigrationRequestForm({ onSubmit }: MigrationRequestFormProps) {
  const [formData, setFormData] = useState<MigrationData>({
    title: '',
    previousSoftware: '',
    memberCount: '',
    planCount: '',
    urgency: 'medium',
    dataDescription: '',
    additionalNotes: ''
  });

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
    setFormData(prev => ({ ...prev, [field]: value }));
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
    }
  };

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2">Migration Request Details</h2>
        <p className="text-gray-400">Provide information about your current gym management system and migration requirements.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Migration Title */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Migration Title <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            placeholder="e.g., FitZone Gym Data Migration"
            className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-red-500'
              }`}
          />
          {errors.title && <p className="mt-1 text-sm text-red-400">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Previous Software */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Previous Software <span className="text-red-400">*</span>
            </label>
            <select
              value={formData.previousSoftware}
              onChange={(e) => handleInputChange('previousSoftware', e.target.value)}
              className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:outline-none focus:ring-2 pr-8 ${errors.previousSoftware ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-red-500'
                }`}
            >
              <option value="">Select previous software</option>
              {softwareOptions.map(software => (
                <option key={software} value={software}>{software}</option>
              ))}
            </select>
            {errors.previousSoftware && <p className="mt-1 text-sm text-red-400">{errors.previousSoftware}</p>}
          </div>

          {/* Urgency Level */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Migration Urgency
            </label>
            <div className="grid grid-cols-2 gap-3">
              {urgencyOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleInputChange('urgency', option.value)}
                  className={`p-3 rounded-lg border text-left transition-all ${formData.urgency === option.value
                    ? `border-${option.color}-500 bg-${option.color}-500/10`
                    : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                    }`}
                >
                  <div className={`text-sm font-medium ${formData.urgency === option.value ? `text-${option.color}-400` : 'text-white'
                    }`}>
                    {option.label}
                  </div>
                  <div className="text-xs text-gray-500">{option.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Member Count */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Estimated Member Count <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              value={formData.memberCount}
              onChange={(e) => handleInputChange('memberCount', e.target.value)}
              placeholder="e.g., 250"
              min="1"
              className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${errors.memberCount ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-red-500'
                }`}
            />
            {errors.memberCount && <p className="mt-1 text-sm text-red-400">{errors.memberCount}</p>}
          </div>

          {/* Plan Count */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Number of Membership Plans <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              value={formData.planCount}
              onChange={(e) => handleInputChange('planCount', e.target.value)}
              placeholder="e.g., 5"
              min="1"
              className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 ${errors.planCount ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-red-500'
                }`}
            />
            {errors.planCount && <p className="mt-1 text-sm text-red-400">{errors.planCount}</p>}
          </div>
        </div>

        {/* Data Description */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Data to be Migrated <span className="text-red-400">*</span>
          </label>
          <textarea
            value={formData.dataDescription}
            onChange={(e) => handleInputChange('dataDescription', e.target.value)}
            rows={4}
            placeholder="Describe the types of data you need to migrate (members, plans, payments, attendance records, etc.)"
            className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 resize-none ${errors.dataDescription ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-red-500'
              }`}
            maxLength={500}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.dataDescription && <p className="text-sm text-red-400">{errors.dataDescription}</p>}
            <p className="text-xs text-gray-500 ml-auto">{formData.dataDescription.length}/500</p>
          </div>
        </div>

        {/* Additional Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Additional Notes
          </label>
          <textarea
            value={formData.additionalNotes}
            onChange={(e) => handleInputChange('additionalNotes', e.target.value)}
            rows={3}
            placeholder="Any additional requirements, deadlines, or special considerations..."
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            maxLength={500}
          />
          <p className="mt-1 text-xs text-gray-500 text-right">{formData.additionalNotes.length}/500</p>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-6 border-t border-gray-800">
          <button
            type="submit"
            className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Continue to File Upload
            <i className="ri-arrow-right-line ml-2"></i>
          </button>
        </div>
      </form>
    </div>
  );
}