import { useState, useCallback, useMemo } from "react";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL" | "ATTACHMENT";
  attachments?: any[];
  status?: 'sending' | 'sent' | 'failed';
}

export const useOptimisticMessages = (initialMessages: Message[] = []) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);

  const addOptimisticMessage = useCallback((message: Partial<Message>, currentUserId: string, currentUserName: string) => {
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      senderId: currentUserId,
      senderName: currentUserName,
      createdAt: new Date().toISOString(),
      messageType: "TEXT",
      status: 'sending',
      ...message,
    } as Message;

    setOptimisticMessages(prev => [...prev, optimisticMsg]);
    return optimisticMsg.id;
  }, []);

  const confirmMessage = useCallback((tempId: string, confirmedMessage: Message) => {
    setOptimisticMessages(prev => prev.filter(msg => msg.id !== tempId));
    setMessages(prev => [...prev, confirmedMessage]);
  }, []);

  const failMessage = useCallback((tempId: string) => {
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.id === tempId 
          ? { ...msg, status: 'failed' as const }
          : msg
      )
    );
  }, []);

  const retryMessage = useCallback((tempId: string) => {
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.id === tempId 
          ? { ...msg, status: 'sending' as const }
          : msg
      )
    );
  }, []);

  const updateMessages = useCallback((newMessages: Message[]) => {
    setMessages(newMessages);
  }, []);

  const allMessages = useMemo(() => {
    return [...messages, ...optimisticMessages].sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages, optimisticMessages]);

  return { 
    allMessages, 
    addOptimisticMessage, 
    confirmMessage, 
    failMessage, 
    retryMessage,
    updateMessages 
  };
};