"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { SmallLoader } from "@/components/ui/UnifiedLoader";
import { SimpleSupportPriority, type CreateTicketInput } from "@/types/simple-support";

interface TicketCreateFormProps {
  onSubmit: (ticketData: CreateTicketInput) => Promise<void>;
  isLoading?: boolean;
  gymId?: string;
}

export default function TicketCreateForm({
  onSubmit,
  isLoading = false,
  gymId
}: TicketCreateFormProps) {
  const [formData, setFormData] = useState<CreateTicketInput>({
    subject: "",
    description: "",
    priority: SimpleSupportPriority.MEDIUM,
    gymId
  });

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

    try {
      await onSubmit(formData);
      
      // Reset form on success
      setFormData({
        subject: "",
        description: "",
        priority: SimpleSupportPriority.MEDIUM,
        gymId
      });
      
      toast.success("Support ticket created successfully!");
    } catch (error) {
      toast.error("Failed to create ticket. Please try again.");
    }
  };

  const getPriorityColor = (priority: SimpleSupportPriority) => {
    switch (priority) {
      case SimpleSupportPriority.LOW: return "text-green-600";
      case SimpleSupportPriority.MEDIUM: return "text-yellow-600";
      case SimpleSupportPriority.HIGH: return "text-orange-600";
      case SimpleSupportPriority.URGENT: return "text-red-600";
      default: return "text-gray-600";
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          Create Support Ticket
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              placeholder="Briefly describe your issue..."
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              maxLength={200}
              required
            />
            <p className="text-xs text-gray-500">
              {formData.subject.length}/200 characters
            </p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Provide detailed information about your issue..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={5}
              required
            />
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Select 
              value={formData.priority} 
              onValueChange={(value: SimpleSupportPriority) => 
                setFormData(prev => ({ ...prev, priority: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SimpleSupportPriority.LOW}>
                  <span className={getPriorityColor(SimpleSupportPriority.LOW)}>
                    Low Priority
                  </span>
                </SelectItem>
                <SelectItem value={SimpleSupportPriority.MEDIUM}>
                  <span className={getPriorityColor(SimpleSupportPriority.MEDIUM)}>
                    Medium Priority
                  </span>
                </SelectItem>
                <SelectItem value={SimpleSupportPriority.HIGH}>
                  <span className={getPriorityColor(SimpleSupportPriority.HIGH)}>
                    High Priority
                  </span>
                </SelectItem>
                <SelectItem value={SimpleSupportPriority.URGENT}>
                  <span className={getPriorityColor(SimpleSupportPriority.URGENT)}>
                    Urgent
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full"
            disabled={isLoading || !formData.subject.trim() || !formData.description.trim()}
          >
            {isLoading ? (
              <>
                <SmallLoader size="xs" customText="" showText={false} duration={0} className="mr-2" />
                Creating Ticket...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Create Support Ticket
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
