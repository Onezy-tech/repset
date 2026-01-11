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
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import {
    AlertCircle,
    CheckCircle,
    Loader2,
    MessageCircle,
    Phone,
    PhoneOff,
    Send,
    User,
    Users,
    WifiOff,
    XCircle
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

interface BulkMessageResult {
    memberId?: string;
    memberName?: string;
    phone?: string;
    success: boolean;
    error?: string;
}

interface SendingProgress {
    isActive: boolean;
    current: number;
    total: number;
    currentMember?: string;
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
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [sendingProgress, setSendingProgress] = useState<SendingProgress>({
        isActive: false,
        current: 0,
        total: 0,
    });
    const [results, setResults] = useState<BulkMessageResult[]>([]);
    const [showResults, setShowResults] = useState(false);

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
            setIsSubmitting(false);
            setSendingProgress({ isActive: false, current: 0, total: 0 });
            setResults([]);
            setShowResults(false);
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
        const membersWithoutPhone = selectedMembers.filter(member => !member.phone);

        if (membersToSend.length === 0) {
            toast.error("No members with phone numbers selected");
            return;
        }

        setIsSubmitting(true);
        setSendingProgress({
            isActive: true,
            current: 0,
            total: membersToSend.length,
        });

        const messageResults: BulkMessageResult[] = [];

        // Add results for members without phone numbers
        for (const member of membersWithoutPhone) {
            messageResults.push({
                memberId: member.id,
                memberName: member.name,
                phone: undefined,
                success: false,
                error: "No phone number available",
            });
        }

        try {
            // Send messages one by one with random delays
            for (let i = 0; i < membersToSend.length; i++) {
                const member = membersToSend[i];
                if (!member) continue;

                // Update progress
                setSendingProgress({
                    isActive: true,
                    current: i,
                    total: membersToSend.length,
                    currentMember: member.name,
                });

                try {
                    // Send message
                    const result = await sendQueuedMessageMutation.mutateAsync({
                        gymId,
                        memberId: member.id,
                        message: formData.message.trim(),
                    });

                    messageResults.push({
                        memberId: member.id,
                        memberName: member.name,
                        phone: member.phone,
                        success: result.success,
                        error: result.success ? undefined : result.data?.error || "Failed to send message",
                    });
                } catch (error: any) {
                    // Handle individual message error without stopping the queue
                    messageResults.push({
                        memberId: member.id,
                        memberName: member.name,
                        phone: member.phone,
                        success: false,
                        error: error.message || "Failed to send message",
                    });
                }

                // Update progress after sending
                setSendingProgress({
                    isActive: true,
                    current: i + 1,
                    total: membersToSend.length,
                    currentMember: member.name,
                });

                // Add random delay between messages (5-45 seconds)
                // Skip delay for the last message
                // ⚙️ CONFIGURATION: Adjust these values to change delay between messages
                if (i < membersToSend.length - 1) {
                    const minDelay = 5000; // 5 seconds - minimum delay between messages
                    const maxDelay = 45000; // 45 seconds - maximum delay between messages (WhatsApp safe limit)
                    const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
                    await new Promise(resolve => setTimeout(resolve, randomDelay));
                }
            }

            // Show results
            setResults(messageResults);
            setShowResults(true);

            const totalSent = messageResults.filter(r => r.success).length;
            const totalFailed = messageResults.filter(r => !r.success).length;

            if (totalSent > 0) {
                toast.success(`Successfully sent ${totalSent} of ${messageResults.length} messages`);
            } else {
                toast.error(`Failed to send any messages (${totalFailed} failures)`);
            }
        } catch (error: any) {
            process.env.NODE_ENV === "development" && console.error("Error in bulk message queue:", error);
            toast.error("An error occurred while sending messages");
        } finally {
            setIsSubmitting(false);
            setSendingProgress({ isActive: false, current: 0, total: 0 });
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
        if (!isSubmitting) {
            onClose();
        }
    };

    const handleStartOver = () => {
        setShowResults(false);
        setResults([]);
        setFormData({ message: "" });
        setErrors({});
    };

    const isWhatsAppReady = connectionStatus?.success && connectionStatus.data.isReady;
    const canSendMessage = isWhatsAppReady && selectedMembers.length > 0 && !isSubmitting;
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

    const renderSendingProgress = () => {
        if (!sendingProgress.isActive) return null;

        const progressPercentage = sendingProgress.total > 0
            ? (sendingProgress.current / sendingProgress.total) * 100
            : 0;

        return (
            <div className="mb-4 p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-center gap-3 mb-3">
                    <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                    <div>
                        <p className="text-blue-400 text-sm font-medium">Sending Messages...</p>
                        <p className="text-blue-300/80 text-xs">
                            {sendingProgress.current} of {sendingProgress.total} messages sent
                        </p>
                    </div>
                </div>
                <Progress value={progressPercentage} className="h-2" />
                {sendingProgress.currentMember && (
                    <p className="text-blue-300/80 text-xs mt-2">
                        Sending to: {sendingProgress.currentMember}
                    </p>
                )}
            </div>
        );
    };

    const renderResults = () => {
        if (!showResults || results.length === 0) return null;

        const successCount = results.filter(r => r.success).length;
        const failureCount = results.filter(r => !r.success).length;

        return (
            <div className="space-y-4">
                {/* Results Summary */}
                <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-600">
                    <h3 className="text-white font-medium text-sm mb-3 flex items-center gap-2">
                        <MessageCircle className="w-4 h-4" />
                        Bulk Message Results
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-green-400" />
                            <span className="text-green-400">{successCount} Successful</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <XCircle className="w-4 h-4 text-red-400" />
                            <span className="text-red-400">{failureCount} Failed</span>
                        </div>
                    </div>
                </div>

                {/* Detailed Results */}
                <div className="max-h-64 overflow-y-auto">
                    <ScrollArea className="h-full">
                        <div className="space-y-2">
                            {results.map((result, index) => (
                                <div
                                    key={`${result.memberId}-${index}`}
                                    className={`flex items-center gap-3 p-3 rounded-lg border ${result.success
                                        ? "bg-green-500/10 border-green-500/20"
                                        : "bg-red-500/10 border-red-500/20"
                                        }`}
                                >
                                    {result.success ? (
                                        <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                                    ) : (
                                        <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-medium ${result.success ? "text-green-400" : "text-red-400"
                                            }`}>
                                            {result.memberName || "Unknown Member"}
                                        </p>
                                        {result.phone && (
                                            <p className="text-xs text-gray-400">{result.phone}</p>
                                        )}
                                        {result.error && (
                                            <p className="text-xs text-red-300/80 mt-1">{result.error}</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                {/* Results Actions */}
                <div className="flex gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleStartOver}
                        className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                        Send Another Message
                    </Button>
                    <Button
                        type="button"
                        onClick={handleClose}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        Done
                    </Button>
                </div>
            </div>
        );
    };

    const renderMessageForm = () => {
        if (showResults) return null;

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                {renderConnectionWarning()}
                {renderMembersSummary()}
                {renderSendingProgress()}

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
                        onClick={handleClose}
                        className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={!canSendMessage || !formData.message.trim() || membersWithPhone.length === 0}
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
                                Send to {membersWithPhone.length} Member{membersWithPhone.length !== 1 ? 's' : ''}
                            </>
                        )}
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
                        {showResults ? "Bulk Message Results" : "Send Bulk WhatsApp Message"}
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        {showResults
                            ? "Review the results of your bulk message operation"
                            : "Send a WhatsApp message to multiple gym members at once"
                        }
                    </DialogDescription>
                </DialogHeader>

                {showResults ? renderResults() : renderMessageForm()}
            </DialogContent>
        </Dialog>
    );
}