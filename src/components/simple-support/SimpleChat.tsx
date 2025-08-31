"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, User, Bot, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { 
  SupportMessage, 
  SimpleSupportMessageType, 
  type SendMessageInput 
} from "@/types/simple-support";
import { useRealTimeMessages } from "@/hooks/useRealTimeMessages";

interface SimpleChatProps {
  ticketId: string;
  messages: SupportMessage[];
  onSendMessage: (messageData: SendMessageInput) => Promise<void>;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  gymId?: string;
  isLoading?: boolean;
  isSupportUser?: boolean; // true for super admins, false for gym users
  onMessagesUpdate?: () => void; // callback to refetch messages
}

export default function SimpleChat({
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
}: SimpleChatProps) {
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
      // Trigger refresh when ticket status changes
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

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [messageContent]);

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
      
      // Real-time notification is handled automatically by the server
      // No need to manually notify here as tRPC will broadcast the message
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

  const getMessageAlignment = (message: SupportMessage) => {
    if (message.messageType === SimpleSupportMessageType.SYSTEM) {
      return "justify-center";
    }
    return isCurrentUserMessage(message) ? "justify-end" : "justify-start";
  };

  const getMessageStyle = (message: SupportMessage) => {
    if (message.messageType === SimpleSupportMessageType.SYSTEM) {
      return "bg-gray-100 text-gray-600 text-center text-sm py-2 px-4 rounded-full max-w-md";
    }
    
    if (isCurrentUserMessage(message)) {
      return "bg-blue-500 text-white max-w-[70%] rounded-lg rounded-br-sm p-3";
    }
    
    return "bg-gray-100 text-gray-900 max-w-[70%] rounded-lg rounded-bl-sm p-3";
  };

  const getSenderInfo = (message: SupportMessage) => {
    const sender = message.sender;
    if (!sender) return { name: "Unknown User", role: "user" };
    
    // Determine if sender is support based on role or if they're not the ticket creator
    const isSenderSupport = sender.role === "SUPERADMIN" || sender.role === "SUPPORT";
    
    return {
      name: sender.name || sender.email,
      role: isSenderSupport ? "support" : "user",
      imageUrl: sender.imageUrl
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Loading chat...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-[600px]">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Send className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => {
            const senderInfo = getSenderInfo(message);
            
            return (
              <div
                key={message.id}
                className={`flex ${getMessageAlignment(message)}`}
              >
                <div className="flex flex-col">
                  {message.messageType === SimpleSupportMessageType.SYSTEM ? (
                    <div className={getMessageStyle(message)}>
                      <Bot className="inline h-4 w-4 mr-2" />
                      {message.content}
                    </div>
                  ) : (
                    <div className="flex items-end gap-2">
                      {!isCurrentUserMessage(message) && (
                        <Avatar className="h-8 w-8 mb-1">
                          <AvatarImage src={senderInfo.imageUrl || undefined} />
                          <AvatarFallback className="text-xs">
                            {senderInfo.name[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      
                      <div className="flex flex-col">
                        {!isCurrentUserMessage(message) && (
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-gray-600">
                              {senderInfo.name}
                            </span>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                senderInfo.role === "support" 
                                  ? "text-blue-600 border-blue-200" 
                                  : "text-gray-600 border-gray-200"
                              }`}
                            >
                              {senderInfo.role === "support" ? (
                                <>
                                  <User className="h-3 w-3 mr-1" />
                                  Support
                                </>
                              ) : (
                                "User"
                              )}
                            </Badge>
                          </div>
                        )}
                        
                        <div className={getMessageStyle(message)}>
                          <p className="whitespace-pre-wrap break-words">
                            {message.content}
                          </p>
                        </div>
                        
                        <div className={`text-xs text-gray-500 mt-1 ${
                          isCurrentUserMessage(message) ? "text-right" : "text-left"
                        }`}>
                          {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                        </div>
                      </div>
                      
                      {isCurrentUserMessage(message) && (
                        <Avatar className="h-8 w-8 mb-1">
                          <AvatarImage src={message.sender?.imageUrl || undefined} />
                          <AvatarFallback className="text-xs bg-blue-500 text-white">
                            {message.sender?.name?.[0]?.toUpperCase() || 'Y'}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <Card className="border-t rounded-none">
        <CardContent className="p-4">
          <form onSubmit={handleSendMessage} className="space-y-3">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
                className="min-h-[80px] max-h-[150px] resize-none pr-12"
                maxLength={2000}
                disabled={isSending}
              />
              <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                {messageContent.length}/2000
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="text-xs text-gray-500">
                  {isSupportUser ? "You are replying as Support" : "Chatting with Support Team"}
                </div>
                <div className={`flex items-center gap-1 text-xs ${
                  connectionState.isConnected 
                    ? "text-green-600" 
                    : connectionState.isConnecting 
                      ? "text-yellow-600" 
                      : "text-red-600"
                }`}>
                  {connectionState.isConnected ? (
                    <Wifi className="h-3 w-3" />
                  ) : (
                    <WifiOff className="h-3 w-3" />
                  )}
                  <span>
                    {connectionState.isConnected 
                      ? "Connected" 
                      : connectionState.isConnecting 
                        ? "Connecting..." 
                        : "Disconnected"}
                  </span>
                </div>
              </div>
              
              <Button 
                type="submit" 
                disabled={!messageContent.trim() || isSending}
                size="sm"
              >
                {isSending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Message
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
