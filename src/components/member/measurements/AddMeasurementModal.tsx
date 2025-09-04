
'use client';

import { useState } from 'react';

interface MeasurementField {
  key: keyof FormData;
  label: string;
  unit: string;
  icon: string;
  required: boolean;
}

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
}

export default function AddMeasurementModal({ onClose }: AddMeasurementModalProps) {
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

  const [isSubmitting, setIsSubmitting] = useState(false);

  const measurementFields: MeasurementField[] = [
    { key: 'weight', label: 'Weight', unit: 'kg', icon: 'ri-scales-3-line', required: true },
    { key: 'bodyFat', label: 'Body Fat', unit: '%', icon: 'ri-pie-chart-line', required: false },
    { key: 'muscleMass', label: 'Muscle Mass', unit: 'kg', icon: 'ri-body-scan-line', required: false },
    { key: 'chest', label: 'Chest', unit: 'cm', icon: 'ri-shirt-line', required: false },
    { key: 'waist', label: 'Waist', unit: 'cm', icon: 'ri-shirt-line', required: false },
    { key: 'hips', label: 'Hips', unit: 'cm', icon: 'ri-shirt-line', required: false },
    { key: 'bicep', label: 'Bicep', unit: 'cm', icon: 'ri-hand-heart-line', required: false },
    { key: 'thigh', label: 'Thigh', unit: 'cm', icon: 'ri-walk-line', required: false },
    { key: 'neck', label: 'Neck', unit: 'cm', icon: 'ri-user-line', required: false },
    { key: 'forearm', label: 'Forearm', unit: 'cm', icon: 'ri-hand-heart-line', required: false },
    { key: 'calf', label: 'Calf', unit: 'cm', icon: 'ri-walk-line', required: false }
  ];

  const handleInputChange = (key: keyof FormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    console.log('Measurement data:', formData);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-700 rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg">
              <i className="ri-add-line text-white text-xl hover:rotate-90 transition-transform duration-300"></i>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Add New Measurement</h2>
              <p className="text-gray-400">Record your body measurements and track progress</p>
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
              {measurementFields.map((field) => (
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
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 pr-12"
                    />
                    <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                      {field.unit}
                    </span>
                  </div>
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
                disabled={isSubmitting || !formData.weight}
                className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 rounded-lg text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02] flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {isSubmitting ? (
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
