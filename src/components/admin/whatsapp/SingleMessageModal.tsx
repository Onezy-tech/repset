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
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { AlertCircle, Loader2, MessageCircle, Send, User, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface SingleMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
    memberId?: string;
    memberName?: string;
    memberPhone?: string;
}

interface MessageFormData {
    message: string;
}

interface ValidationErrors {
    message?: string;
}

export default function SingleMessageModal({
    isOpen,
    onClose,
    gymId,
    memberId,
    memberName,
    memberPhone,
}: SingleMessageModalProps) {
    const [formData, setFormData] = useState<MessageFormData>({
        message: "",
    });
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // API queries and mutations
    const { data: connectionStatus, refetch: refetchConnection } = api.admin.whatsapp.isReady.useQuery(
        { gymId },
        { enabled: isOpen }
    );

    const sendMessageMutation = api.admin.whatsapp.sendMessage.useMutation();

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setFormData({ message: "" });
            setErrors({});
            setIsSubmitting(false);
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

        if (!memberId) {
            toast.error("Member ID is required");
            return;
        }

        setIsSubmitting(true);

        try {
            const result = await sendMessageMutation.mutateAsync({
                gymId,
                memberId,
                message: formData.message.trim(),
            });

            if (result.success) {
                toast.success(result.message || "Message sent successfully!");
                setFormData({ message: "" });
                onClose();
            } else {
                toast.error(result.message || "Failed to send message");
            }
        } catch (error: any) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error sending message:", error);
            const errorMessage = error.message || "Failed to send message. Please try again.";
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleInputChange = (field: keyof MessageFormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: undefined }));
        }
    };

    const isWhatsAppReady = connectionStatus?.success && connectionStatus.data.isReady;
    const canSendMessage = isWhatsAppReady && memberId && !isSubmitting;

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

    const renderMemberInfo = () => {
        if (!memberId) {
            return (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-red-400 text-sm font-medium">No Member Selected</p>
                        <p className="text-red-300/80 text-xs mt-1">
                            Please select a member to send a message.
                        </p>
                    </div>
                </div>
            );
        }

        return (
            <div className="mb-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                        <p className="text-blue-400 font-medium text-sm">
                            {memberName || "Unknown Member"}
                        </p>
                        {memberPhone && (
                            <p className="text-blue-300/80 text-xs">
                                {memberPhone}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700">
                <DialogHeader>
                    <DialogTitle className="text-white flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-blue-500" />
                        Send WhatsApp Message
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Send a personal WhatsApp message to a gym member
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {renderConnectionWarning()}
                    {renderMemberInfo()}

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
                            disabled={isSubmitting}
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
                            onClick={onClose}
                            className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!canSendMessage || !formData.message.trim()}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <Send className="w-4 h-4 mr-2" />
                                    Send Message
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}