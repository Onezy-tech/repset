"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import {
    CheckCircle,
    Loader2,
    MessageCircle,
    Phone,
    PhoneOff,
    Search,
    Send,
    User,
    Users,
    WifiOff,
    XCircle
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface WhatsAppMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
}

// Using any type for members to avoid type conflicts with API response

interface MessageFormData {
    message: string;
    messageType: 'single' | 'bulk';
    selectedMemberId?: string;
    selectedMemberIds: string[];
}

interface ValidationErrors {
    message?: string;
    member?: string;
}

interface BulkMessageResult {
    memberId?: string;
    memberName?: string;
    phone?: string;
    success: boolean;
    error?: string;
}

export default function WhatsAppMessageModal({
    isOpen,
    onClose,
    gymId,
}: WhatsAppMessageModalProps) {
    const [formData, setFormData] = useState<MessageFormData>({
        message: "",
        messageType: 'single',
        selectedMemberIds: [],
    });
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [showResults, setShowResults] = useState(false);
    const [bulkResults, setBulkResults] = useState<BulkMessageResult[]>([]);

    // API queries and mutations
    const { data: connectionStatus, refetch: refetchConnection } = api.admin.whatsapp.isReady.useQuery(
        { gymId },
        { enabled: isOpen }
    );

    const { data: membersData, isLoading: membersLoading } = api.gym.members.getMembers.useQuery(
        {
            gymId,
            sortBy: 'name',
            sortOrder: 'asc',
            limit: 100,
            offset: 0,
        },
        { enabled: isOpen }
    );

    const sendMessageMutation = api.admin.whatsapp.sendMessage.useMutation();
    const sendBulkMessageMutation = api.admin.whatsapp.sendBulkMessage.useMutation();

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setFormData({
                message: "",
                messageType: 'single',
                selectedMemberIds: [],
            });
            setErrors({});
            setIsSubmitting(false);
            setSearchTerm("");
            setShowResults(false);
            setBulkResults([]);
            refetchConnection();
        }
    }, [isOpen, refetchConnection]);

    const members: any[] = membersData?.data?.members || [];
    const filteredMembers = members.filter((member: any) =>
        (member.user.name && member.user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (member.user.phone && member.user.phone.includes(searchTerm)) ||
        (member.user.email && member.user.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const selectedMembers = members.filter((member: any) =>
        formData.selectedMemberIds.includes(member.id)
    );

    const selectedSingleMember = formData.selectedMemberId
        ? members.find((member: any) => member.id === formData.selectedMemberId)
        : null;

    const validateForm = (): boolean => {
        const newErrors: ValidationErrors = {};

        // Validate message
        if (!formData.message.trim()) {
            newErrors.message = "Message cannot be empty";
        } else if (formData.message.length > 1000) {
            newErrors.message = "Message cannot exceed 1000 characters";
        }

        // Validate member selection
        if (formData.messageType === 'single' && !formData.selectedMemberId) {
            newErrors.member = "Please select a member";
        } else if (formData.messageType === 'bulk' && formData.selectedMemberIds.length === 0) {
            newErrors.member = "Please select at least one member";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            if (formData.messageType === 'single' && formData.selectedMemberId) {
                // Send single message
                const result = await sendMessageMutation.mutateAsync({
                    gymId,
                    memberId: formData.selectedMemberId,
                    message: formData.message.trim(),
                });

                if (result.success) {
                    toast.success("Message sent successfully!");
                    onClose();
                } else {
                    toast.error(result.message || "Failed to send message");
                }
            } else if (formData.messageType === 'bulk' && formData.selectedMemberIds.length > 0) {
                // Send bulk messages
                const result = await sendBulkMessageMutation.mutateAsync({
                    gymId,
                    memberIds: formData.selectedMemberIds,
                    message: formData.message.trim(),
                });

                if (result.success && result.data) {
                    const { totalSent, totalFailed, results } = result.data;
                    setBulkResults(results || []);
                    setShowResults(true);

                    if (totalSent > 0) {
                        toast.success(`Successfully sent ${totalSent} of ${totalSent + totalFailed} messages`);
                    } else {
                        toast.error(`Failed to send any messages (${totalFailed} failures)`);
                    }
                } else {
                    toast.error(result.message || "Failed to send bulk messages");
                }
            }
        } catch (error: any) {
            console.error("Error sending message:", error);
            const errorMessage = error.message || "Failed to send message. Please try again.";
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleInputChange = (field: keyof MessageFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // Clear errors when user makes changes
        if (errors.message && field === 'message') {
            setErrors(prev => ({ ...prev, message: undefined }));
        }
        if (errors.member && (field === 'selectedMemberId' || field === 'selectedMemberIds')) {
            setErrors(prev => ({ ...prev, member: undefined }));
        }
    };

    const handleMemberSelect = (memberId: string) => {
        if (formData.messageType === 'single') {
            handleInputChange('selectedMemberId', memberId);
        } else {
            const isSelected = formData.selectedMemberIds.includes(memberId);
            const newSelectedIds = isSelected
                ? formData.selectedMemberIds.filter(id => id !== memberId)
                : [...formData.selectedMemberIds, memberId];
            handleInputChange('selectedMemberIds', newSelectedIds);
        }
    };

    const handleSelectAll = () => {
        const membersWithPhone = filteredMembers.filter((member: any) => member.user.phone);
        handleInputChange('selectedMemberIds', membersWithPhone.map((member: any) => member.id));
    };

    const handleDeselectAll = () => {
        handleInputChange('selectedMemberIds', []);
    };

    const handleStartOver = () => {
        setShowResults(false);
        setBulkResults([]);
        setFormData({
            message: "",
            messageType: 'single',
            selectedMemberIds: [],
        });
        setErrors({});
    };

    const isWhatsAppReady = connectionStatus?.success && connectionStatus.data.isReady;
    const canSendMessage = isWhatsAppReady && !isSubmitting;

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

    const renderMessageTypeSelector = () => (
        <div className="space-y-2">
            <Label className="text-gray-200 text-sm font-medium">Message Type</Label>
            <div className="flex gap-2">
                <Button
                    type="button"
                    variant={formData.messageType === 'single' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                        handleInputChange('messageType', 'single');
                        handleInputChange('selectedMemberIds', []);
                    }}
                    className={formData.messageType === 'single'
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'border-gray-600 text-gray-300 hover:bg-gray-800'
                    }
                    disabled={isSubmitting}
                >
                    <User className="w-4 h-4 mr-2" />
                    Single Message
                </Button>
                <Button
                    type="button"
                    variant={formData.messageType === 'bulk' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                        handleInputChange('messageType', 'bulk');
                        handleInputChange('selectedMemberId', undefined);
                    }}
                    className={formData.messageType === 'bulk'
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'border-gray-600 text-gray-300 hover:bg-gray-800'
                    }
                    disabled={isSubmitting}
                >
                    <Users className="w-4 h-4 mr-2" />
                    Bulk Message
                </Button>
            </div>
        </div>
    );

    const renderMemberSelection = () => {
        if (membersLoading) {
            return (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                    <span className="ml-2 text-gray-400">Loading members...</span>
                </div>
            );
        }

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-gray-200 text-sm font-medium">
                        {formData.messageType === 'single' ? 'Select Member' : 'Select Members'}
                    </Label>
                    {formData.messageType === 'bulk' && (
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleSelectAll}
                                className="border-gray-600 text-gray-300 hover:bg-gray-800 text-xs"
                                disabled={isSubmitting}
                            >
                                Select All
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleDeselectAll}
                                className="border-gray-600 text-gray-300 hover:bg-gray-800 text-xs"
                                disabled={isSubmitting}
                            >
                                Deselect All
                            </Button>
                        </div>
                    )}
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        placeholder="Search members by name, phone, or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-gray-800 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                        disabled={isSubmitting}
                    />
                </div>

                {/* Selected count for bulk */}
                {formData.messageType === 'bulk' && formData.selectedMemberIds.length > 0 && (
                    <div className="text-sm text-blue-400">
                        {formData.selectedMemberIds.length} member{formData.selectedMemberIds.length !== 1 ? 's' : ''} selected
                    </div>
                )}

                {/* Members list */}
                <div className="max-h-64 overflow-y-auto border border-gray-600 rounded-lg">
                    <ScrollArea className="h-full">
                        <div className="p-2 space-y-1">
                            {filteredMembers.length === 0 ? (
                                <div className="text-center py-8 text-gray-400">
                                    {searchTerm ? 'No members found matching your search' : 'No members available'}
                                </div>
                            ) : (
                                filteredMembers.map((member: any) => {
                                    const isSelected = formData.messageType === 'single'
                                        ? formData.selectedMemberId === member.id
                                        : formData.selectedMemberIds.includes(member.id);

                                    return (
                                        <div
                                            key={member.id}
                                            onClick={() => handleMemberSelect(member.id)}
                                            className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${isSelected
                                                ? 'bg-blue-500/20 border border-blue-500/40'
                                                : 'bg-gray-800/50 hover:bg-gray-800 border border-transparent'
                                                }`}
                                        >
                                            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
                                                <User className="w-4 h-4 text-gray-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className={`text-sm font-medium ${isSelected ? 'text-blue-400' : 'text-gray-300'}`}>
                                                    {member.user.name || 'Unknown Member'}
                                                </p>
                                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                                    {member.user.phone ? (
                                                        <span className="flex items-center gap-1">
                                                            <Phone className="w-3 h-3 text-green-400" />
                                                            {member.user.phone}
                                                        </span>
                                                    ) : (
                                                        <span className="flex items-center gap-1">
                                                            <PhoneOff className="w-3 h-3 text-orange-400" />
                                                            No phone
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {isSelected && (
                                                <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </ScrollArea>
                </div>

                {errors.member && (
                    <p className="text-red-400 text-xs">{errors.member}</p>
                )}
            </div>
        );
    };

    const renderBulkResults = () => {
        if (!showResults || bulkResults.length === 0) return null;

        const successCount = bulkResults.filter(r => r.success).length;
        const failureCount = bulkResults.filter(r => !r.success).length;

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
                            {bulkResults.map((result, index) => (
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
                        onClick={onClose}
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
                {renderMessageTypeSelector()}
                {renderMemberSelection()}

                <div className="space-y-2">
                    <Label htmlFor="message" className="text-gray-200 text-sm font-medium">
                        Message
                    </Label>
                    <Textarea
                        id="message"
                        value={formData.message}
                        onChange={(e) => handleInputChange("message", e.target.value)}
                        placeholder="Type your WhatsApp message here..."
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
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4 mr-2" />
                                {formData.messageType === 'single'
                                    ? 'Send Message'
                                    : `Send to ${formData.selectedMemberIds.length} Member${formData.selectedMemberIds.length !== 1 ? 's' : ''}`
                                }
                            </>
                        )}
                    </Button>
                </div>
            </form>
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-2xl bg-gray-900 border-gray-700 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-white flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-green-500" />
                        {showResults ? "WhatsApp Message Results" : "Send WhatsApp Message"}
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        {showResults
                            ? "Review the results of your WhatsApp message operation"
                            : "Send WhatsApp messages to gym members - single or bulk messaging"
                        }
                    </DialogDescription>
                </DialogHeader>

                {showResults ? renderBulkResults() : renderMessageForm()}
            </DialogContent>
        </Dialog>
    );
}