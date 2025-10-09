
'use client';

import { useCreateBulkMeasurements } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { MEASUREMENT_FIELDS, formDataToMeasurements, validateMeasurementValue } from '@/lib/measurement-utils';
import { useState } from 'react';

interface FormData {
  date: string;
  weight: string;
  bodyFat: string;
  muscleMass: string;
  chest: string;
  waist: string;
  hips: string;
  bicep: string;
  thigh: string;
  neck: string;
  forearm: string;
  calf: string;
  notes: string;
}

interface AddMeasurementModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddMeasurementModal({ onClose, onSuccess }: AddMeasurementModalProps) {
  const { createBulkMeasurements, isLoading } = useCreateBulkMeasurements();
  const { data: profileData } = api.memberProfile.getProfile.useQuery();

  const [formData, setFormData] = useState<FormData>({
    date: new Date().toISOString().split('T')[0] || "",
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

  const handleInputChange = (key: keyof FormData, value: string) => {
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

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[999]">
      <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-700 rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg">
              <i className="ri-add-line text-white text-xl hover:rotate-90 transition-transform duration-300"></i>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Add New Measurement</h2>
              <p className="text-gray-400">Record your body measurements and track progress</p>
              <p className="text-xs text-yellow-400 mt-1">
                <i className="ri-information-line mr-1"></i>
                If measurements exist for the selected date, they will be updated
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-all duration-300 hover:rotate-90"
          >
            <i className="ri-close-line"></i>
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Date */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <i className="ri-calendar-line text-purple-500 mr-2"></i>
                  Measurement Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                />
              </div>

              {/* Measurement Fields */}
              {MEASUREMENT_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <i className={`${field.icon} text-purple-500 mr-2`}></i>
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
                      className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 pr-12 ${errors[field.key] ? 'border-red-500' : 'border-gray-700'
                        }`}
                    />
                    <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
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
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <i className="ri-sticky-note-line text-purple-500 mr-2"></i>
                  Notes (Optional)
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
                  placeholder="Add any notes about your measurements, how you're feeling, etc."
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-6 border-t border-gray-700">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-6 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-all duration-300 hover:scale-[1.02] whitespace-nowrap"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isLoading || !formData.weight}
                className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 rounded-lg text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02] flex items-center justify-center gap-2 whitespace-nowrap"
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
        </div>
      </div>
    </div>
  );
}
