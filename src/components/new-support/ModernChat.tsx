'use client';

import { useRealTimeMessages } from "@/hooks/useRealTimeMessages";
import {
    SimpleSupportMessageType,
    SupportMessage,
    type SendMessageInput
} from "@/types/simple-support";
import { formatDistanceToNow } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface ModernChatProps {
    ticketId: string;
    messages: SupportMessage[];
    onSendMessage: (messageData: SendMessageInput) => Promise<void>;
    currentUserId: string;
    currentUserName: string;
    currentUserRole: string;
    gymId?: string;
    isLoading?: boolean;
    isSupportUser?: boolean;
    onMessagesUpdate?: () => void;
}

export default function ModernChat({
    ticketId,
    messages: initialMessages,
    onSendMessage,
    currentUserId,
    currentUserName,
    currentUserRole,
    gymId,
    isLoading = false,
    isSupportUser = false,
    onMessagesUpdate
}: ModernChatProps) {
    const [messageContent, setMessageContent] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [messages, setMessages] = useState<SupportMessage[]>(initialMessages);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Real-time connection for instant messaging
    const { connectionState } = useRealTimeMessages({
        ticketId,
        currentUserId,
        onNewMessage: (message: SupportMessage) => {
            setMessages(prev => [...prev, message]);
        },
        onStatusChange: (status: string) => {
            if (onMessagesUpdate) {
                onMessagesUpdate();
            }
        },
        enabled: true,
    });

    // Update messages when initialMessages change
    useEffect(() => {
        setMessages(initialMessages);
    }, [initialMessages]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();

        const content = messageContent.trim();
        if (!content) {
            toast.error("Please enter a message");
            return;
        }

        if (content.length > 2000) {
            toast.error("Message is too long (max 2000 characters)");
            return;
        }

        setIsSending(true);
        try {
            await onSendMessage({
                ticketId,
                content
            });

            setMessageContent("");
            textareaRef.current?.focus();
        } catch (error) {
            toast.error("Failed to send message. Please try again.");
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage(e);
        }
    };

    const isCurrentUserMessage = (message: SupportMessage) => {
        return message.senderId === currentUserId;
    };

    const getSenderInfo = (message: SupportMessage) => {
        const sender = message.sender;
        if (!sender) return { name: "Unknown User", role: "user" };

        const isSenderSupport = sender.role === "SUPERADMIN" || sender.role === "SUPPORT";

        return {
            name: sender.name || sender.email,
            role: isSenderSupport ? "support" : "user",
            imageUrl: sender.imageUrl
        };
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-8 h-full bg-gray-900/20">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full"
                />
                <span className="ml-3 text-gray-400 text-lg">Loading chat...</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-gradient-to-br from-gray-900/30 to-gray-800/30">
            {/* Chat Header */}
            <div className="bg-gray-800/50 border-b border-gray-700/50 px-6 py-4 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center"
                        >
                            <i className="ri-message-3-line text-white text-lg"></i>
                        </motion.div>
                        <div>
                            <h3 className="text-white font-semibold text-lg">Live Chat</h3>
                            <div className="flex items-center gap-2">
                                <motion.div
                                    animate={{ scale: connectionState.isConnected ? [1, 1.2, 1] : 1 }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                    className={`w-2 h-2 rounded-full ${connectionState.isConnected
                                        ? "bg-green-400"
                                        : connectionState.isConnecting
                                            ? "bg-yellow-400"
                                            : "bg-red-400"
                                        }`}
                                />
                                <span className="text-sm text-gray-400">
                                    {connectionState.isConnected
                                        ? "Connected to Support"
                                        : connectionState.isConnecting
                                            ? "Connecting..."
                                            : "Disconnected"}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="text-sm text-gray-400">
                        {messages.length} message{messages.length !== 1 ? 's' : ''}
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-gray-900/10 to-gray-800/20">
                {messages.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center py-12"
                    >
                        <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full flex items-center justify-center"
                        >
                            <i className="ri-chat-3-line text-2xl text-gray-400"></i>
                        </motion.div>
                        <h3 className="text-lg font-medium text-white mb-2">Start the conversation</h3>
                        <p className="text-gray-400">Send a message to get help from our support team</p>
                    </motion.div>
                ) : (
                    <AnimatePresence>
                        {messages.map((message, index) => {
                            const senderInfo = getSenderInfo(message);
                            const isCurrentUser = isCurrentUserMessage(message);

                            if (message.messageType === SimpleSupportMessageType.SYSTEM) {
                                return (
                                    <motion.div
                                        key={message.id}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="flex justify-center"
                                    >
                                        <div className="bg-gray-800/50 text-gray-300 text-center text-sm py-2 px-4 rounded-full max-w-md border border-gray-700/50">
                                            <i className="ri-information-line mr-2"></i>
                                            {message.content}
                                        </div>
                                    </motion.div>
                                );
                            }

                            return (
                                <motion.div
                                    key={message.id}
                                    initial={{ opacity: 0, x: isCurrentUser ? 50 : -50 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                                >
                                    <div className={`flex items-end gap-3 max-w-[60%] ${isCurrentUser ? "flex-row-reverse" : "flex-row"}`}>
                                        {/* Avatar */}
                                        <motion.div
                                            whileHover={{ scale: 1.1 }}
                                            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${isCurrentUser
                                                ? "bg-gradient-to-br from-red-500 to-red-600"
                                                : senderInfo.role === "support"
                                                    ? "bg-gradient-to-br from-blue-500 to-blue-600"
                                                    : "bg-gradient-to-br from-gray-600 to-gray-700"
                                                }`}
                                        >
                                            {senderInfo.imageUrl ? (
                                                <img
                                                    src={senderInfo.imageUrl}
                                                    alt={senderInfo.name}
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            ) : (
                                                senderInfo.name[0]?.toUpperCase() || 'U'
                                            )}
                                        </motion.div>

                                        {/* Message Content */}
                                        <div className={`flex flex-col min-w-0 ${isCurrentUser ? "items-end" : "items-start"}`}>
                                            {/* Sender Info */}
                                            <div className={`flex items-center gap-2 mb-1 ${isCurrentUser ? "flex-row-reverse" : "flex-row"}`}>
                                                <span className="text-sm font-medium text-gray-300 truncate">
                                                    {isCurrentUser ? "You" : senderInfo.name}
                                                </span>
                                                {senderInfo.role === "support" && !isCurrentUser && (
                                                    <motion.span
                                                        whileHover={{ scale: 1.05 }}
                                                        className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs font-medium rounded-full border border-blue-500/30 flex-shrink-0"
                                                    >
                                                        <i className="ri-customer-service-line mr-1"></i>
                                                        Support
                                                    </motion.span>
                                                )}
                                                <span className="text-xs text-gray-500 flex-shrink-0">
                                                    {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                                                </span>
                                            </div>

                                            {/* Message Bubble */}
                                            <motion.div
                                                whileHover={{ scale: 1.02 }}
                                                className={`relative p-4 rounded-2xl min-w-0 max-w-full ${isCurrentUser
                                                    ? "bg-gradient-to-br from-red-500 to-red-600 text-white rounded-br-md"
                                                    : "bg-gray-800/50 text-gray-100 rounded-bl-md border border-gray-700/50"
                                                    }`}
                                            >
                                                <p className="whitespace-pre-wrap break-words text-base leading-relaxed overflow-wrap-anywhere">
                                                    {message.content}
                                                </p>

                                                {/* Message tail */}
                                                <div className={`absolute bottom-0 w-4 h-4 ${isCurrentUser
                                                    ? "right-0 bg-red-600 transform rotate-45 translate-x-2 translate-y-2"
                                                    : "left-0 bg-gray-800/50 border-l border-b border-gray-700/50 transform rotate-45 -translate-x-2 translate-y-2"
                                                    }`} />
                                            </motion.div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-gray-800/50 border-t border-gray-700/50 p-6 backdrop-blur-sm">
                <form onSubmit={handleSendMessage} className="space-y-4">
                    <div className="relative">
                        <textarea
                            ref={textareaRef}
                            value={messageContent}
                            onChange={(e) => setMessageContent(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
                            className="w-full bg-gray-900/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 p-4 pr-16 min-h-[60px] max-h-[150px] resize-none focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                            maxLength={2000}
                            disabled={isSending}
                            rows={1}
                            style={{
                                height: 'auto',
                                minHeight: '60px'
                            }}
                            onInput={(e) => {
                                const target = e.target as HTMLTextAreaElement;
                                target.style.height = 'auto';
                                target.style.height = Math.min(target.scrollHeight, 150) + 'px';
                            }}
                        />
                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                            {messageContent.length}/2000
                        </div>
                    </div>

                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="text-sm text-gray-400">
                                {isSupportUser ? (
                                    <span className="flex items-center gap-2">
                                        <i className="ri-shield-check-line text-blue-400"></i>
                                        Replying as Support
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        <i className="ri-user-line text-gray-400"></i>
                                        Chatting with Support Team
                                    </span>
                                )}
                            </div>
                        </div>

                        <motion.button
                            type="submit"
                            disabled={!messageContent.trim() || isSending}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center gap-2"
                        >
                            {isSending ? (
                                <>
                                    <motion.i
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                        className="ri-loader-4-line"
                                    ></motion.i>
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <motion.i
                                        whileHover={{ x: 5 }}
                                        className="ri-send-plane-fill"
                                    ></motion.i>
                                    Send Message
                                </>
                            )}
                        </motion.button>
                    </div>
                </form>
            </div>
        </div>
    );
}
