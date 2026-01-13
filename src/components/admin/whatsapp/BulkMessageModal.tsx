"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppQueueManager } from "@/lib/whatsapp-queue";
import { api } from "@/trpc";
import {
    AlertCircle,
    MessageCircle,
    Phone,
    PhoneOff,
    Send,
    User,
    Users,
    WifiOff
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface BulkMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
    selectedMembers: Array<{
        id: string;
        name: string;
        phone?: string;
    }>;
}

interface MessageFormData {
    message: string;
}

interface ValidationErrors {
    message?: string;
}

export default function BulkMessageModal({
    isOpen,
    onClose,
    gymId,
    selectedMembers,
}: BulkMessageModalProps) {
    const [formData, setFormData] = useState<MessageFormData>({
        message: "",
    });
    const [errors, setErrors] = useState<ValidationErrors>({});

    // API queries and mutations
    const { data: connectionStatus, refetch: refetchConnection } = api.admin.whatsapp.isReady.useQuery(
        { gymId },
        { enabled: isOpen }
    );

    const sendQueuedMessageMutation = api.admin.whatsapp.sendQueuedMessage.useMutation();

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setFormData({ message: "" });
            setErrors({});
            refetchConnection();
        }
    }, [isOpen, refetchConnection]);

    const validateForm = (): boolean => {
        const newErrors: ValidationErrors = {};

        // Validate message
        if (!formData.message.trim()) {
            newErrors.message = "Message cannot be empty";
        } else if (formData.message.length > 1000) {
            newErrors.message = "Message cannot exceed 1000 characters";
        } else if (formData.message.length < 1) {
            newErrors.message = "Message must be at least 1 character";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        if (selectedMembers.length === 0) {
            toast.error("No members selected");
            return;
        }

        // Filter members with phone numbers
        const membersToSend = selectedMembers.filter(member => member.phone);

        if (membersToSend.length === 0) {
            toast.error("No members with phone numbers selected");
            return;
        }

        try {
            // Create queue
            const queueManager = WhatsAppQueueManager.getInstance();
            queueManager.createQueue(gymId, selectedMembers, formData.message.trim());

            // Start processing in background
            queueManager.startProcessing(async (gymId: string, memberId: string, message: string) => {
                try {
                    const result = await sendQueuedMessageMutation.mutateAsync({
                        gymId,
                        memberId,
                        message,
                    });
                    return result;
                } catch (error: any) {
                    return {
                        success: false,
                        data: { error: error.message || "Failed to send message" }
                    };
                }
            });

            toast.success(`Started sending messages to ${membersToSend.length} members. You can close this modal.`);

            // Close modal immediately - queue continues in background
            onClose();
        } catch (error: any) {
            process.env.NODE_ENV === "development" && console.error("Error starting message queue:", error);
            toast.error("Failed to start message queue");
        }
    };

    const handleInputChange = (field: keyof MessageFormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: undefined }));
        }
    };

    const handleClose = () => {
        onClose();
    };

    const isWhatsAppReady = connectionStatus?.success && connectionStatus.data.isReady;
    const canSendMessage = isWhatsAppReady && selectedMembers.length > 0;
    const membersWithPhone = selectedMembers.filter(member => member.phone);
    const membersWithoutPhone = selectedMembers.filter(member => !member.phone);

    const renderConnectionWarning = () => {
        if (!connectionStatus?.success || !connectionStatus.data.isReady) {
            return (
                <div className="mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3">
                    <WifiOff className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-yellow-400 text-sm font-medium">WhatsApp Not Connected</p>
                        <p className="text-yellow-300/80 text-xs mt-1">
                            Please set up and connect WhatsApp before sending messages.
                        </p>
                    </div>
                </div>
            );
        }
        return null;
    };

    const renderMembersSummary = () => {
        if (selectedMembers.length === 0) {
            return (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-red-400 text-sm font-medium">No Members Selected</p>
                        <p className="text-red-300/80 text-xs mt-1">
                            Please select members to send bulk messages.
                        </p>
                    </div>
                </div>
            );
        }

        return (
            <div className="mb-4 space-y-3">
                {/* Summary */}
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <Users className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                            <p className="text-blue-400 font-medium text-sm">
                                {selectedMembers.length} Member{selectedMembers.length !== 1 ? 's' : ''} Selected
                            </p>
                            <p className="text-blue-300/80 text-xs">
                                {membersWithPhone.length} with phone numbers, {membersWithoutPhone.length} without
                            </p>
                        </div>
                    </div>
                </div>

                {/* Members without phone warning */}
                {membersWithoutPhone.length > 0 && (
                    <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                        <div className="flex items-start gap-3">
                            <PhoneOff className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-orange-400 text-sm font-medium">
                                    {membersWithoutPhone.length} member{membersWithoutPhone.length !== 1 ? 's' : ''} without phone numbers
                                </p>
                                <p className="text-orange-300/80 text-xs mt-1">
                                    These members will be skipped: {membersWithoutPhone.map(m => m.name).join(', ')}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Selected members list */}
                <div className="max-h-32 overflow-y-auto">
                    <ScrollArea className="h-full">
                        <div className="space-y-1">
                            {selectedMembers.map((member) => (
                                <div
                                    key={member.id}
                                    className="flex items-center gap-2 p-2 rounded bg-gray-800/50 text-xs"
                                >
                                    <User className="w-3 h-3 text-gray-400" />
                                    <span className="text-gray-300 flex-1">{member.name}</span>
                                    {member.phone ? (
                                        <Phone className="w-3 h-3 text-green-400" />
                                    ) : (
                                        <PhoneOff className="w-3 h-3 text-orange-400" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            </div>
        );
    };

    const renderMessageForm = () => {
        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                {renderConnectionWarning()}
                {renderMembersSummary()}

                <div className="space-y-2">
                    <Label htmlFor="message" className="text-gray-200 text-sm font-medium">
                        Message
                    </Label>
                    <Textarea
                        id="message"
                        value={formData.message}
                        onChange={(e) => handleInputChange("message", e.target.value)}
                        placeholder="Type your message here..."
                        rows={4}
                        maxLength={1000}
                        className={`bg-gray-800 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20 resize-none ${errors.message ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""
                            }`}
                    />
                    <div className="flex justify-between items-center">
                        {errors.message && (
                            <p className="text-red-400 text-xs">{errors.message}</p>
                        )}
                        <div className="ml-auto">
                            <span className={`text-xs ${formData.message.length > 900
                                ? "text-yellow-400"
                                : formData.message.length > 950
                                    ? "text-orange-400"
                                    : "text-gray-500"
                                }`}>
                                {formData.message.length}/1000
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-3 pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClose}
                        className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={!canSendMessage || !formData.message.trim() || membersWithPhone.length === 0}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send className="w-4 h-4 mr-2" />
                        Send to {membersWithPhone.length} Member{membersWithPhone.length !== 1 ? 's' : ''}
                    </Button>
                </div>
            </form>
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-2xl bg-gray-900 border-gray-700 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-white flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-blue-500" />
                        Send Bulk WhatsApp Message
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Send a WhatsApp message to multiple gym members at once
                    </DialogDescription>
                </DialogHeader>

                {renderMessageForm()}
            </DialogContent>
        </Dialog>
    );
}