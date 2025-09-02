"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Ruler, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AddMeasurementModalProps } from "@/types/member/progress";

interface MeasurementFormData {
  date: string;
  type: 'weight' | 'bodyFat' | 'muscleMass' | '';
  value: string;
}

const measurementTypes = [
  { value: 'weight', label: 'Weight', unit: 'kg' },
  { value: 'bodyFat', label: 'Body Fat %', unit: '%' },
  { value: 'muscleMass', label: 'Muscle Mass %', unit: '%' },
];

export const AddMeasurementModal: React.FC<AddMeasurementModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [formData, setFormData] = useState<MeasurementFormData>({
    date: new Date().toISOString().split('T')[0],
    type: '',
    value: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement TRPC mutation for adding measurement
    console.log('Adding measurement:', formData);
    onClose();
    // Reset form
    setFormData({
      date: new Date().toISOString().split('T')[0],
      type: '',
      value: '',
    });
  };

  const selectedType = measurementTypes.find(type => type.value === formData.type);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Ruler className="h-5 w-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-white">Add Measurement</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Date Input */}
                <div className="space-y-2">
                  <Label htmlFor="date" className="text-gray-300">Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="pl-10 bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                      required
                    />
                  </div>
                </div>

                {/* Measurement Type */}
                <div className="space-y-2">
                  <Label className="text-gray-300">Measurement Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => setFormData({ ...formData, type: value as any })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500">
                      <SelectValue placeholder="Select measurement type" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {measurementTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value} className="text-white hover:bg-gray-700">
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Value Input */}
                <div className="space-y-2">
                  <Label htmlFor="value" className="text-gray-300">
                    Value {selectedType && `(${selectedType.unit})`}
                  </Label>
                  <Input
                    id="value"
                    type="number"
                    step="0.1"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                    placeholder={selectedType ? `Enter ${selectedType.label.toLowerCase()}` : "Enter value"}
                    required
                  />
                </div>

                {/* Informational Text */}
                {selectedType && (
                  <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                    <p className="text-gray-400 text-sm">
                      Recording your {selectedType.label.toLowerCase()} helps track your fitness progress over time.
                      Make sure to measure at the same time of day for consistency.
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    Cancel
                  </Button>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                    <Button
                      type="submit"
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      disabled={!formData.type || !formData.value}
                    >
                      Add Measurement
                    </Button>
                  </motion.div>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};