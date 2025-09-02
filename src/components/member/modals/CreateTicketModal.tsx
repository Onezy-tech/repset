"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Ticket, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateTicketModalProps, CreateTicketFormData } from "@/types/member/support";
import { SimpleSupportPriority } from "@/types/simple-support";

const priorityOptions = [
  { value: 'LOW' as SimpleSupportPriority, label: 'Low', color: 'text-green-400' },
  { value: 'MEDIUM' as SimpleSupportPriority, label: 'Medium', color: 'text-yellow-400' },
  { value: 'HIGH' as SimpleSupportPriority, label: 'High', color: 'text-red-400' },
];

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [formData, setFormData] = useState<CreateTicketFormData>({
    subject: '',
    priority: 'MEDIUM',
    description: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // TODO: Implement TRPC mutation for creating ticket
      console.log('Creating ticket:', formData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      onClose();
      // Reset form
      setFormData({
        subject: '',
        priority: 'MEDIUM',
        description: '',
      });
    } catch (error) {
      console.error('Error creating ticket:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const characterCount = formData.description.length;
  const maxCharacters = 500;
  const isOverLimit = characterCount > maxCharacters;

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
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-lg">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Ticket className="h-5 w-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-white">Create Support Ticket</h3>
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
                {/* Subject Input */}
                <div className="space-y-2">
                  <Label htmlFor="subject" className="text-gray-300">Subject</Label>
                  <Input
                    id="subject"
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                    placeholder="Brief description of your issue"
                    required
                  />
                </div>

                {/* Priority Selection */}
                <div className="space-y-2">
                  <Label className="text-gray-300">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value as SimpleSupportPriority })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500">
                      <SelectValue placeholder="Select priority level" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value} className="text-white hover:bg-gray-700">
                          <span className={option.color}>{option.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Description Textarea */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-gray-300">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500 min-h-[120px] resize-none"
                    placeholder="Please provide detailed information about your issue..."
                    required
                  />
                  <div className="flex items-center justify-between text-sm">
                    <span className={`${isOverLimit ? 'text-red-400' : 'text-gray-400'}`}>
                      {characterCount}/{maxCharacters} characters
                    </span>
                    {isOverLimit && (
                      <div className="flex items-center gap-1 text-red-400">
                        <AlertCircle className="h-3 w-3" />
                        <span>Character limit exceeded</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Informational Text */}
                <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                  <p className="text-gray-400 text-sm">
                    Our support team typically responds within 2-4 hours during business hours. 
                    For urgent issues, please call our support line directly.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                    <Button
                      type="submit"
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      disabled={!formData.subject || !formData.description || isOverLimit || isSubmitting}
                    >
                      {isSubmitting ? 'Creating...' : 'Create Ticket'}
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