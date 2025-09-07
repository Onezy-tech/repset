'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { MEASUREMENT_FIELDS } from '@/lib/measurement-utils';

interface SetGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (goalData: GoalFormData) => void;
}

interface GoalFormData {
  measurementType: string;
  targetValue: string;
  deadline: Date;
  description: string;
}

const SetGoalModal: React.FC<SetGoalModalProps> = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState<GoalFormData>({
    measurementType: '',
    targetValue: '',
    deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
    description: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    
    if (!formData.measurementType) {
      newErrors.measurementType = 'Please select a measurement type';
    }
    
    if (!formData.targetValue) {
      newErrors.targetValue = 'Please enter a target value';
    } else {
      const value = parseFloat(formData.targetValue);
      if (isNaN(value) || value <= 0) {
        newErrors.targetValue = 'Please enter a valid positive number';
      }
    }
    
    if (!formData.deadline) {
      newErrors.deadline = 'Please select a deadline';
    } else if (formData.deadline <= new Date()) {
      newErrors.deadline = 'Deadline must be in the future';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onSave(formData);
      handleClose();
    }
  };

  const handleClose = () => {
    setFormData({
      measurementType: '',
      targetValue: '',
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      description: '',
    });
    setErrors({});
    onClose();
  };

  const selectedField = MEASUREMENT_FIELDS.find(field => field.typeCode === formData.measurementType);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
              <i className="ri-target-line text-white text-sm"></i>
            </div>
            Set New Goal
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Measurement Type */}
          <div className="space-y-2">
            <Label htmlFor="measurementType">Measurement Type</Label>
            <Select 
              value={formData.measurementType} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, measurementType: value }))}
            >
              <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                <SelectValue placeholder="Select measurement type" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                {MEASUREMENT_FIELDS.filter(field => !field.required || field.key !== 'notes').map((field) => (
                  <SelectItem key={field.typeCode} value={field.typeCode} className="text-white hover:bg-gray-700">
                    <div className="flex items-center gap-2">
                      <i className={`${field.icon} text-sm`}></i>
                      <span>{field.label} ({field.unit})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.measurementType && (
              <p className="text-red-400 text-sm">{errors.measurementType}</p>
            )}
          </div>

          {/* Target Value */}
          <div className="space-y-2">
            <Label htmlFor="targetValue">
              Target Value {selectedField && `(${selectedField.unit})`}
            </Label>
            <Input
              id="targetValue"
              type="number"
              step="0.1"
              min="0"
              value={formData.targetValue}
              onChange={(e) => setFormData(prev => ({ ...prev, targetValue: e.target.value }))}
              className="bg-gray-800 border-gray-600 text-white"
              placeholder={`Enter target ${selectedField?.label.toLowerCase() || 'value'}`}
            />
            {errors.targetValue && (
              <p className="text-red-400 text-sm">{errors.targetValue}</p>
            )}
          </div>

          {/* Deadline */}
          <div className="space-y-2">
            <Label htmlFor="deadline">Target Deadline</Label>
            <Input
              id="deadline"
              type="date"
              value={formData.deadline ? format(formData.deadline, 'yyyy-MM-dd') : ''}
              min={format(new Date(), 'yyyy-MM-dd')}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                deadline: e.target.value ? new Date(e.target.value) : new Date()
              }))}
              className="bg-gray-800 border-gray-600 text-white"
            />
            {errors.deadline && (
              <p className="text-red-400 text-sm">{errors.deadline}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="bg-gray-800 border-gray-600 text-white"
              placeholder="Add a note about your goal..."
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700"
            >
              <i className="ri-target-line mr-2"></i>
              Set Goal
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SetGoalModal;
