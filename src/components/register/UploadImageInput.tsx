'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface UploadImageInputProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number; // in MB
  className?: string;
  children?: React.ReactNode;
}

export default function UploadImageInput({
  onFileSelect,
  accept = "image/*",
  maxSize = 5,
  className = "",
  children
}: UploadImageInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    // Check file size
    if (file.size > maxSize * 1024 * 1024) {
      alert(`File size must be less than ${maxSize}MB`);
      return;
    }
    
    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileChange(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  return (
    <div className={className}>
      <div
        className={`border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer ${
          dragOver
            ? 'border-red-500 bg-red-500/10'
            : 'border-gray-600 bg-gray-800/30 hover:border-red-500/50'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        {children || (
          <div className="p-8 text-center">
            <i className="ri-upload-cloud-line text-4xl text-gray-400 mb-4"></i>
            <p className="text-white font-medium mb-1">Upload Image</p>
            <p className="text-gray-400 text-sm">Drag & drop or click to browse</p>
            <p className="text-gray-500 text-xs mt-2">
              {accept.includes('image') ? 'PNG, JPG' : accept} up to {maxSize}MB
            </p>
          </div>
        )}
      </div>
      
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleFileChange(e.target.files)}
        className="hidden"
      />
    </div>
  );
}