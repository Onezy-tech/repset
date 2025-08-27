"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User } from "lucide-react";
import { format } from "date-fns";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: "TEXT" | "SYSTEM";
}

interface ChatInterfaceProps {
  ticketId: string;
  currentUser: any; // User object from Clerk
  dashboardContext: 'member' | 'staff' | 'admin' | 'superadmin';
  gymId?: string;
  messages?: Message[];
  onSendMessage?: (content: string) => Promise<void>;
  isLoading?: boolean;
  isSending?: boolean;
  disabled?: boolean;
  placeholder?: string;
  title?: string;
}

export default function ChatInterface({
  ticketId,
  currentUser,
  dashboardContext,
  gymId,
  messages: propMessages,
  onSendMessage: propOnSendMessage,
  isLoading: propIsLoading = false,
  isSending: propIsSending = false,
  disabled: propDisabled = false,
  placeholder = "Type your message...",
  title = "Conversation",
}: ChatInterfaceProps) {
  // Local state for when not using external props
  const [messages, setMessages] = useState<Message[]>(propMessages || []);
  const [isLoading, setIsLoading] = useState(propIsLoading);
  const [isSending, setIsSending] = useState(propIsSending);
  const [disabled, setDisabled] = useState(propDisabled);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load ticket data if not provided via props
  useEffect(() => {
    if (!propMessages) {
      const loadTicketData = async () => {
        setIsLoading(true);
        try {
          // TODO: Replace with actual tRPC query
          // const ticketData = await api.tickets.getById.query({ 
          //   id: ticketId,
          //   dashboardContext,
          //   gymId 
          // });
          
          // Mock data for now
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const mockMessages: Message[] = [
            {
              id: "1",
              content: `Hello! I'm having an issue with my ${dashboardContext} dashboard. Can you help?`,
              senderId: currentUser.id,
              senderName: currentUser.fullName || "You",
              senderImageUrl: currentUser.imageUrl,
              createdAt: new Date(Date.now() - 3600000).toISOString(),
              messageType: "TEXT",
            },
            {
              id: "2",
              content: "Hi! I'd be happy to help you with your issue. Could you please describe what specific problem you're experiencing?",
              senderId: "support-1",
              senderName: "Support",
              createdAt: new Date(Date.now() - 1800000).toISOString(),
              messageType: "TEXT",
            },
          ];
          
          setMessages(mockMessages);
        } catch (error) {
          console.error("Error loading ticket data:", error);
        } finally {
          setIsLoading(false);
        }
      };

      loadTicketData();
    }
  }, [ticketId, dashboardContext, gymId, currentUser, propMessages]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || isSending || disabled) return;

    setIsSending(true);
    
    try {
      if (propOnSendMessage) {
        await propOnSendMessage(newMessage.trim());
      } else {
        // TODO: Replace with actual tRPC mutation
        // await api.messages.send.mutate({
        //   ticketId,
        //   content: newMessage.trim(),
        //   dashboardContext,
        // });
        
        // Mock sending message
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const mockMessage: Message = {
          id: Date.now().toString(),
          content: newMessage.trim(),
          senderId: currentUser.id,
          senderName: currentUser.fullName || "You",
          senderImageUrl: currentUser.imageUrl,
          createdAt: new Date().toISOString(),
          messageType: "TEXT",
        };
        
        setMessages(prev => [...prev, mockMessage]);
      }
      
      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="h-[600px] flex flex-col">
        <CardHeader className="flex-shrink-0">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0">
          <div className="flex-1 px-6 py-4">
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex space-x-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                      <div className="h-16 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="flex-shrink-0">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      
      {/* Messages */}
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 px-6">
          <div className="space-y-4 py-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600">No messages yet. Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => {
                const isCurrentUser = message.senderId === currentUser.id;
                const isSystemMessage = message.messageType === "SYSTEM";
                
                if (isSystemMessage) {
                  return (
                    <div key={message.id} className="flex justify-center">
                      <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                        {message.content}
                      </div>
                    </div>
                  );
                }
                
                return (
                  <div key={message.id} className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}>
                    <div className={`flex max-w-[70%] ${isCurrentUser ? "flex-row-reverse" : "flex-row"}`}>
                      <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarImage src={message.senderImageUrl} />
                        <AvatarFallback>
                          {isCurrentUser ? (
                            <User className="w-4 h-4" />
                          ) : (
                            message.senderName.charAt(0).toUpperCase()
                          )}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className={`mx-3 ${isCurrentUser ? "text-right" : "text-left"}`}>
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-medium text-gray-900">
                            {isCurrentUser ? "You" : message.senderName}
                          </span>
                          <span className="text-xs text-gray-500">
                            {format(new Date(message.createdAt), "p")}
                          </span>
                        </div>
                        
                        <div
                          className={`rounded-lg px-4 py-2 ${
                            isCurrentUser
                              ? "bg-red-600 text-white"
                              : "bg-gray-100 text-gray-900"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
        
        {/* Message Input */}
        <div className="border-t p-4">
          <form onSubmit={handleSendMessage} className="flex space-x-2">
            <Textarea
              ref={textareaRef}
              placeholder={placeholder}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              className="flex-1 min-h-[40px] max-h-[120px] resize-none"
              disabled={isSending || disabled}
            />
            <Button
              type="submit"
              disabled={!newMessage.trim() || isSending || disabled}
              className="bg-red-600 hover:bg-red-700"
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
          {disabled && (
            <p className="text-sm text-gray-500 mt-2">
              This conversation is closed. You cannot send new messages.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}