'use client';

import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { motion } from 'framer-motion';

interface DragDropUploadProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  maxSize?: number; // in MB
  disabled?: boolean;
  uploading?: boolean;
  children: React.ReactNode;
  className?: string;
}

export default function DragDropUpload({
  onFilesSelected,
  accept = 'image/*',
  multiple = false,
  maxFiles = 1,
  maxSize = 8,
  disabled = false,
  uploading = false,
  children,
  className = '',
}: DragDropUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFiles = (files: File[]): File[] => {
    const validFiles: File[] = [];
    
    for (const file of files) {
      // Check file type
      if (accept && !file.type.match(accept.replace('*', '.*'))) {
        continue;
      }
      
      // Check file size
      if (file.size > maxSize * 1024 * 1024) {
        continue;
      }
      
      validFiles.push(file);
      
      // Check max files limit
      if (validFiles.length >= maxFiles) {
        break;
      }
    }
    
    return validFiles;
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !uploading) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (disabled || uploading) return;
    
    const files = Array.from(e.dataTransfer.files);
    const validFiles = validateFiles(files);
    
    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = validateFiles(files);
    
    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
    
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  };

  const handleClick = () => {
    if (!disabled && !uploading) {
      fileInputRef.current?.click();
    }
  };

  return (
    <motion.div
      className={`relative transition-all duration-200 ${
        isDragOver ? 'scale-105' : 'scale-100'
      } ${className}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      whileHover={!disabled && !uploading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !uploading ? { scale: 0.98 } : {}}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || uploading}
      />
      
      <div
        className={`
          border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all duration-200
          ${isDragOver 
            ? 'border-red-400 bg-red-500/10 scale-105' 
            : 'border-gray-600 bg-gray-800/30'
          }
          ${disabled || uploading 
            ? 'opacity-50 cursor-not-allowed' 
            : 'hover:border-gray-500 hover:bg-gray-800/50'
          }
        `}
      >
        {children}
      </div>
      
      {isDragOver && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-red-500/20 border-2 border-red-400 border-dashed rounded-xl flex items-center justify-center pointer-events-none"
        >
          <div className="text-center">
            <i className="ri-upload-cloud-line text-4xl text-red-400 mb-2"></i>
            <p className="text-red-400 font-medium">Drop files here</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
