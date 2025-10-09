
'use client';

import { useCreateBulkMeasurements } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { MEASUREMENT_FIELDS, formDataToMeasurements, validateMeasurementValue } from '@/lib/measurement-utils';
import { MeasurementFormData } from '@/types/member/measurements';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';

interface AddMeasurementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddMeasurementModal({ isOpen, onClose, onSuccess }: AddMeasurementModalProps) {
  const { createBulkMeasurements, isLoading } = useCreateBulkMeasurements();
  const { data: profileData } = api.memberProfile.getProfile.useQuery();

  const [formData, setFormData] = useState<MeasurementFormData>({
    date: new Date().toISOString().substring(0, 10),
    weight: '',
    bodyFat: '',
    muscleMass: '',
    chest: '',
    waist: '',
    hips: '',
    bicep: '',
    thigh: '',
    neck: '',
    forearm: '',
    calf: '',
    notes: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate all fields
    const newErrors: Record<string, string> = {};

    MEASUREMENT_FIELDS.forEach(field => {
      const value = formData[field.key];
      if (field.required && (!value || value.trim() === '')) {
        newErrors[field.key] = `${field.label} is required`;
      } else if (value && value.trim() !== '') {
        const validation = validateMeasurementValue(value, field.typeCode);
        if (!validation.isValid) {
          newErrors[field.key] = validation.error || 'Invalid value';
        }
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      // Get member profile ID from API data
      const memberProfileId = profileData?.data?.id;
      if (!memberProfileId) {
        throw new Error('Member profile not found');
      }

      const measurements = formDataToMeasurements(formData, memberProfileId);
      if (measurements.length === 0) {
        throw new Error('Please enter at least one measurement');
      }

      await createBulkMeasurements({
        memberProfileId,
        measurements,
        recordedAt: new Date(formData.date),
      });

      onSuccess?.();
      onClose();
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error submitting measurements:', error);
    }
  };

  const handleInputChange = (key: keyof MeasurementFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));

    // Clear error when user starts typing
    if (errors[key]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[key];
        return newErrors;
      });
    }

    // Validate the field if it has a corresponding measurement field
    const measurementField = MEASUREMENT_FIELDS.find(field => field.key === key);
    if (measurementField && value.trim() !== '') {
      const validation = validateMeasurementValue(value, measurementField.typeCode);
      if (!validation.isValid) {
        setErrors(prev => ({
          ...prev,
          [key]: validation.error || 'Invalid value'
        }));
      }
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
            className="bg-gray-900 rounded-xl border border-gray-800 p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Add New Measurement</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <i className="ri-calendar-line text-red-500 mr-2"></i>
                  Measurement Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Measurement Fields */}
              {MEASUREMENT_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <i className={`${field.icon} text-red-500 mr-2`}></i>
                    {field.label} {field.required && <span className="text-red-400">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      value={formData[field.key]}
                      onChange={(e) => handleInputChange(field.key, e.target.value)}
                      required={field.required}
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                      className={`w-full px-3 py-2 bg-gray-800 border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent pr-12 ${errors[field.key] ? 'border-red-500' : 'border-gray-700'}`}
                    />
                    <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                      {field.unit}
                    </span>
                  </div>
                  {errors[field.key] && (
                    <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                      <i className="ri-error-warning-line"></i>
                      {errors[field.key]}
                    </p>
                  )}
                </div>
              ))}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <i className="ri-sticky-note-line text-red-500 mr-2"></i>
                  Notes (Optional)
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                  placeholder="Add any notes about your measurements, how you're feeling, etc."
                  maxLength={500}
                />
                <div className="text-xs text-gray-400 mt-1">
                  {formData.notes.length}/500 characters
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !formData.weight}
                  className="px-6 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <i className="ri-loader-line animate-spin"></i>
                      Saving...
                    </>
                  ) : (
                    <>
                      <i className="ri-save-line"></i>
                      Save Measurement
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
