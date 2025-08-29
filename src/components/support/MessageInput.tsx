"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Send, 
  Paperclip, 
  X, 
  File,
  Image as ImageIcon,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFileUpload } from "@/hooks/useFileUpload";
import { formatFileSize, isImageFile } from "@/lib/support/fileUpload";

interface MessageInputProps {
  onSendMessage: (content: string, attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }>) => Promise<void>;
  onReplyCancel?: () => void;
  replyTo?: {
    id: string;
    content: string;
    senderName: string;
  };
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function MessageInput({
  onSendMessage,
  onReplyCancel,
  replyTo,
  placeholder = "Type your message...",
  disabled = false,
  className,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<Array<{
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { uploadFiles, isUploading, error: uploadError } = useFileUpload({
    maxFiles: 5,
    onUploadComplete: (result) => {
      if (result.success && result.files) {
        setAttachments(prev => [...prev, ...result.files!]);
      }
    },
  });

  const handleSend = async () => {
    if ((!message.trim() && attachments.length === 0) || isLoading || isUploading) return;

    setIsLoading(true);
    try {
      await onSendMessage(message.trim(), attachments.length > 0 ? attachments : undefined);
      setMessage("");
      setAttachments([]);
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const files = Array.from(selectedFiles);
    await uploadFiles(files);
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
  };

  return (
    <div className={cn("border-t bg-white", className)}>
      {/* Reply Context */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-50 border-b flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="text-xs text-gray-600 font-medium mb-1">
              Replying to {replyTo.senderName}
            </div>
            <div className="text-sm text-gray-700 truncate">
              {replyTo.content}
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={onReplyCancel}
            className="ml-2 h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* File Attachments */}
      {attachments.length > 0 && (
        <div className="px-4 py-2 border-b bg-gray-50">
          <div className="flex flex-wrap gap-2">
            {attachments.map((attachment, index) => (
              <div
                key={index}
                className="flex items-center gap-2 bg-white border rounded px-2 py-1"
              >
                {isImageFile(attachment.mimeType) ? (
                  <ImageIcon className="h-3 w-3 text-gray-500" />
                ) : (
                  <File className="h-3 w-3 text-gray-500" />
                )}
                <div className="flex flex-col">
                  <span className="text-xs text-gray-700 max-w-[100px] truncate">
                    {attachment.fileName}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatFileSize(attachment.fileSize)}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeAttachment(index)}
                  className="h-4 w-4 p-0 hover:bg-red-100"
                >
                  <X className="h-2 w-2" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Error */}
      {uploadError && (
        <div className="px-4 py-2 border-b bg-red-50">
          <p className="text-xs text-red-600">{uploadError}</p>
        </div>
      )}

      {/* Input Area */}
      <div
        className={cn(
          "p-4 relative",
          dragActive && "bg-blue-50 border-blue-200"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {dragActive && (
          <div className="absolute inset-0 bg-blue-50 bg-opacity-90 flex items-center justify-center border-2 border-dashed border-blue-300 rounded">
            <div className="text-blue-600 text-center">
              <Paperclip className="h-8 w-8 mx-auto mb-2" />
              <p className="text-sm font-medium">Drop files here to attach</p>
            </div>
          </div>
        )}

        <div className="flex gap-2 items-end">
          {/* File Upload Button */}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isLoading}
            className="flex-shrink-0"
          >
            <Paperclip className="h-4 w-4" />
          </Button>

          {/* Message Input */}
          <div className="flex-1">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                adjustTextareaHeight();
              }}
              onKeyDown={handleKeyPress}
              placeholder={placeholder}
              disabled={disabled || isLoading}
              className="min-h-[40px] max-h-[120px] resize-none border-0 shadow-none focus-visible:ring-0 p-2"
              rows={1}
            />
          </div>

          {/* Send Button */}
          <Button
            onClick={handleSend}
            disabled={disabled || isLoading || isUploading || (!message.trim() && attachments.length === 0)}
            size="sm"
            className="flex-shrink-0"
          >
            {isLoading || isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.txt"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />
      </div>
    </div>
  );
}