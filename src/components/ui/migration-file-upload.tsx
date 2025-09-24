"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Upload, X, FileText, Image, Database, Archive, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useUploadThing } from "@/lib/uploadthing";
import type { MigrationFileType } from "@prisma/client";

interface FileWithProgress {
  file: File;
  progress: number;
  uploaded: boolean;
  error?: string;
  url?: string;
  description?: string;
  containsMembers?: boolean;
  containsPlans?: boolean;
  containsPayments?: boolean;
  containsClasses?: boolean;
}

interface MigrationFileUploadProps {
  onFilesUploaded: (files: {
    url: string;
    name: string;
    size: number;
    type: string;
    description?: string;
    containsMembers?: boolean;
    containsPlans?: boolean;
    containsPayments?: boolean;
    containsClasses?: boolean;
  }[]) => void;
  maxFiles?: number;
  disabled?: boolean;
}

const ACCEPTED_FILE_TYPES = {
  'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
  'application/pdf': ['.pdf'],
  'text/csv': ['.csv'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/json': ['.json'],
  'text/plain': ['.txt'],
  'application/sql': ['.sql'],
  'application/zip': ['.zip']
};

const getFileIcon = (file: File) => {
  const type = file.type;
  if (type.startsWith('image/')) return <Image className="w-6 h-6 text-blue-500" />;
  if (type === 'application/pdf') return <FileText className="w-6 h-6 text-red-500" />;
  if (type.includes('sheet') || type.includes('excel') || type === 'text/csv') return <Database className="w-6 h-6 text-green-500" />;
  if (type === 'application/zip') return <Archive className="w-6 h-6 text-purple-500" />;
  return <FileText className="w-6 h-6 text-gray-500" />;
};

const getFileType = (file: File): MigrationFileType => {
  const type = file.type;
  if (type.startsWith('image/')) return 'IMAGE';
  if (type === 'application/pdf') return 'PDF';
  if (type.includes('sheet') || type.includes('excel') || type === 'text/csv') return 'SPREADSHEET';
  if (type === 'application/json') return 'JSON';
  if (type === 'text/plain') return 'TEXT';
  if (type === 'application/sql') return 'DATABASE';
  return 'OTHER';
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function MigrationFileUpload({ 
  onFilesUploaded, 
  maxFiles = 20, 
  disabled = false 
}: MigrationFileUploadProps) {
  const [files, setFiles] = useState<FileWithProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const { startUpload } = useUploadThing("migrationFiles", {
    onClientUploadComplete: (res) => {
      console.log("Upload completed:", res);
      
      // Update files with upload results
      setFiles(prev => prev.map(f => {
        const uploadResult = res?.find(r => r.name === f.file.name);
        if (uploadResult) {
          return {
            ...f,
            uploaded: true,
            progress: 100,
            url: uploadResult.url
          };
        }
        return f;
      }));

      // Prepare files data for callback
      const uploadedFiles = files.map(f => ({
        url: res?.find(r => r.name === f.file.name)?.url || '',
        name: f.file.name,
        size: f.file.size,
        type: f.file.type,
        description: f.description,
        containsMembers: f.containsMembers,
        containsPlans: f.containsPlans,
        containsPayments: f.containsPayments,
        containsClasses: f.containsClasses
      })).filter(f => f.url);

      onFilesUploaded(uploadedFiles);
      setIsUploading(false);
      toast.success(`Successfully uploaded ${res?.length || 0} files`);
    },
    onUploadError: (error: Error) => {
      console.error("Upload error:", error);
      setIsUploading(false);
      toast.error(`Upload failed: ${error.message}`);
      
      // Mark files as failed
      setFiles(prev => prev.map(f => ({
        ...f,
        error: error.message,
        progress: 0
      })));
    },
    onUploadProgress: (progress: number) => {
      // Update progress for all files (simplified)
      setFiles(prev => prev.map(f => ({
        ...f,
        progress: f.uploaded ? 100 : progress
      })));
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (disabled) return;
    
    if (files.length + acceptedFiles.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed`);
      return;
    }

    const newFiles: FileWithProgress[] = acceptedFiles.map(file => ({
      file,
      progress: 0,
      uploaded: false
    }));

    setFiles(prev => [...prev, ...newFiles]);
  }, [files.length, maxFiles, disabled]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxFiles: maxFiles - files.length,
    disabled: disabled || isUploading
  });

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const updateFileMetadata = (index: number, updates: Partial<FileWithProgress>) => {
    setFiles(prev => prev.map((f, i) => i === index ? { ...f, ...updates } : f));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Please select files to upload");
      return;
    }

    setIsUploading(true);
    const filesToUpload = files.filter(f => !f.uploaded).map(f => f.file);
    
    try {
      await startUpload(filesToUpload);
    } catch (error) {
      console.error("Upload failed:", error);
      setIsUploading(false);
      toast.error("Upload failed. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      <Card>
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary'}
              ${disabled || isUploading ? 'cursor-not-allowed opacity-50' : ''}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            {isDragActive ? (
              <p className="text-lg font-medium text-primary">Drop your files here...</p>
            ) : (
              <div>
                <p className="text-lg font-medium mb-2">
                  Drag & drop your migration files here, or click to browse
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  Supports: Images, PDFs, Excel/CSV files, JSON, text files, SQL dumps, and ZIP archives
                </p>
                <p className="text-xs text-gray-500">
                  Maximum {maxFiles} files • Up to 200MB per file
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Selected Files ({files.length})</h3>
            <Button 
              onClick={handleUpload}
              disabled={disabled || isUploading || files.every(f => f.uploaded)}
              size="sm"
            >
              {isUploading ? "Uploading..." : "Upload All Files"}
            </Button>
          </div>

          <div className="space-y-3">
            {files.map((fileItem, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-4">
                  {/* File header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      {getFileIcon(fileItem.file)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{fileItem.file.name}</p>
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <span>{formatFileSize(fileItem.file.size)}</span>
                          <Badge variant="outline" className="text-xs">
                            {getFileType(fileItem.file)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {fileItem.uploaded && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {fileItem.error && (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                        disabled={isUploading}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  {fileItem.progress > 0 && fileItem.progress < 100 && (
                    <Progress value={fileItem.progress} className="h-2" />
                  )}

                  {/* Error message */}
                  {fileItem.error && (
                    <p className="text-sm text-red-600">Error: {fileItem.error}</p>
                  )}

                  {/* File description */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Describe what data this file contains:
                    </label>
                    <Textarea
                      placeholder="e.g., Member list with names and contact info, Membership plans and pricing, Payment history from 2023..."
                      value={fileItem.description || ''}
                      onChange={(e) => updateFileMetadata(index, { description: e.target.value })}
                      className="text-sm"
                      rows={2}
                    />
                  </div>

                  {/* Data type checkboxes */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      What type of data does this file contain?
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`members-${index}`}
                          checked={fileItem.containsMembers || false}
                          onCheckedChange={(checked) => 
                            updateFileMetadata(index, { containsMembers: !!checked })
                          }
                        />
                        <label htmlFor={`members-${index}`} className="text-sm">
                          Members
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`plans-${index}`}
                          checked={fileItem.containsPlans || false}
                          onCheckedChange={(checked) => 
                            updateFileMetadata(index, { containsPlans: !!checked })
                          }
                        />
                        <label htmlFor={`plans-${index}`} className="text-sm">
                          Plans
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`payments-${index}`}
                          checked={fileItem.containsPayments || false}
                          onCheckedChange={(checked) => 
                            updateFileMetadata(index, { containsPayments: !!checked })
                          }
                        />
                        <label htmlFor={`payments-${index}`} className="text-sm">
                          Payments
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`classes-${index}`}
                          checked={fileItem.containsClasses || false}
                          onCheckedChange={(checked) => 
                            updateFileMetadata(index, { containsClasses: !!checked })
                          }
                        />
                        <label htmlFor={`classes-${index}`} className="text-sm">
                          Classes
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}