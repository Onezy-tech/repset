"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Send, Paperclip, X } from "lucide-react";

interface MessageAttachment {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
}

interface MessageInputProps {
  onSendMessage: (data: { content: string; attachments?: MessageAttachment[] }) => void;
  disabled?: boolean;
  placeholder?: string;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const validateFile = (file: File): boolean => {
  // Check file size (10MB limit)
  if (file.size > 10 * 1024 * 1024) {
    toast.error(`File ${file.name} is too large (max 10MB)`);
    return false;
  }

  // Check file type whitelist
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (!allowedTypes.includes(file.type)) {
    toast.error(`File type ${file.type} is not allowed`);
    return false;
  }

  return true;
};

export const MessageInput: React.FC<MessageInputProps> = ({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "Type your message..." 
}) => {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleFileSelect = (files: FileList) => {
    const validFiles = Array.from(files).filter(validateFile);
    setAttachments(prev => [...prev, ...validFiles]);
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFiles = async (files: File[]): Promise<MessageAttachment[]> => {
    // Mock file upload - in real implementation, upload to your file storage
    return files.map(file => ({
      fileName: file.name,
      fileUrl: URL.createObjectURL(file), // This would be the actual uploaded URL
      fileSize: file.size,
      mimeType: file.type,
    }));
  };

  const handleSend = async () => {
    if (!message.trim() && attachments.length === 0) return;
    if (disabled || isUploading) return;
    
    try {
      setIsUploading(true);
      
      let uploadedAttachments: MessageAttachment[] = [];
      
      if (attachments.length > 0) {
        uploadedAttachments = await uploadFiles(attachments);
      }
      
      onSendMessage({
        content: message.trim(),
        attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined,
      });
      
      setMessage("");
      setAttachments([]);
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setIsUploading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  };

  return (
    <div className="border-t p-4 space-y-3">
      {/* File Attachments Preview */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((file, index) => (
            <div key={index} className="flex items-center space-x-2 bg-gray-100 rounded-lg px-3 py-2">
              <Paperclip className="w-4 h-4 text-gray-500" />
              <span className="text-sm truncate max-w-32">{file.name}</span>
              <span className="text-xs text-gray-500">({formatFileSize(file.size)})</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => removeAttachment(index)}
                className="h-6 w-6 p-0"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
      
      {/* Message Input */}
      <div className="flex space-x-2">
        <Textarea
          ref={textareaRef}
          placeholder={placeholder}
          value={message}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          className="flex-1 min-h-[40px] max-h-[120px] resize-none"
          disabled={disabled || isUploading}
        />
        
        <div className="flex flex-col space-y-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isUploading}
            className="h-10 w-10 p-0"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <Button
            onClick={handleSend}
            disabled={disabled || isUploading || (!message.trim() && attachments.length === 0)}
            className="h-10 w-10 p-0"
          >
            {isUploading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
        accept="image/*,.pdf,.doc,.docx,.txt"
      />
    </div>
  );
};