
'use client';

import { type CreateTicketInput, SimpleSupportPriority } from '@/types/simple-support';
import { useState } from 'react';
import { toast } from 'sonner';

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (ticketData: CreateTicketInput) => Promise<void>;
  isLoading?: boolean;
  gymId?: string;
}

export default function CreateTicketModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  gymId
}: CreateTicketModalProps) {
  const [formData, setFormData] = useState<CreateTicketInput>({
    subject: '',
    description: '',
    priority: SimpleSupportPriority.MEDIUM,
    gymId
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const priorities = [
    { value: SimpleSupportPriority.LOW, label: 'Low', color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/20' },
    { value: SimpleSupportPriority.MEDIUM, label: 'Medium', color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/20' },
    { value: SimpleSupportPriority.HIGH, label: 'High', color: 'text-orange-400', bg: 'bg-orange-400/10 border-orange-400/20' },
    { value: SimpleSupportPriority.URGENT, label: 'Urgent', color: 'text-red-400', bg: 'bg-red-400/10 border-red-400/20' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.subject.trim()) {
      toast.error("Please enter a subject");
      return;
    }

    if (!formData.description.trim()) {
      toast.error("Please describe your issue");
      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit(formData);

      // Reset form on success
      setFormData({
        subject: '',
        description: '',
        priority: SimpleSupportPriority.MEDIUM,
        gymId
      });

      toast.success("Support ticket created successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to create ticket. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-700/50 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl transform transition-all duration-300 hover:shadow-red-500/10">
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/30 px-8 py-6 border-b border-gray-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                <i className="ri-add-line text-2xl text-white"></i>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Create Support Ticket</h2>
                <p className="text-gray-400 text-sm mt-1">Get help from our support team</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 bg-gray-700/50 hover:bg-gray-600/50 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 group"
            >
              <i className="ri-close-line text-xl text-gray-400 group-hover:text-white group-hover:rotate-90 transition-all duration-200"></i>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Subject */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-200">
              <i className="ri-text text-red-400 mr-2"></i>
              Subject
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Brief description of your issue..."
              maxLength={200}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200 hover:bg-gray-800/70"
              required
            />
            <p className="text-xs text-gray-500">
              {formData.subject.length}/200 characters
            </p>
          </div>



          {/* Priority */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-200">
              <i className="ri-flag-line text-red-400 mr-2"></i>
              Priority Level
            </label>
            <div className="flex gap-3">
              {priorities.map((priority) => (
                <button
                  key={priority.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, priority: priority.value })}
                  className={`flex-1 px-4 py-3 rounded-xl border font-medium text-sm transition-all duration-200 hover:scale-105 ${formData.priority === priority.value
                    ? `${priority.bg} border-current ${priority.color} shadow-lg`
                    : 'bg-gray-800/30 border-gray-600/30 text-gray-400 hover:bg-gray-700/40'
                    }`}
                >
                  {priority.label}
                  {priority.value === SimpleSupportPriority.URGENT && formData.priority === priority.value && (
                    <i className="ri-alarm-warning-line ml-2 animate-pulse"></i>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-200">
              <i className="ri-file-text-line text-red-400 mr-2"></i>
              Description
            </label>
            <div className="relative">
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Please provide detailed information about your issue, including steps to reproduce, expected behavior, and any error messages..."
                rows={6}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200 hover:bg-gray-800/70 resize-none"
                required
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-gray-700/50">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-xl font-medium transition-all duration-200 hover:scale-105 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!formData.subject.trim() || !formData.description.trim() || isSubmitting || isLoading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 whitespace-nowrap flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <i className="ri-loader-4-line animate-spin"></i>
                  Creating Ticket...
                </>
              ) : (
                <>
                  <i className="ri-send-plane-fill"></i>
                  Create Ticket
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
