'use client';

import { useUploadThing } from '@/lib/uploadthing';
import { FileUploadStepProps, UploadedFile } from '@/types/migration';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

export default function FileUploadStep({ migrationData, onFilesUpload, onBack, existingFiles = [] }: FileUploadStepProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(existingFiles);
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // UploadThing hook for migration files
  const { startUpload, isUploading: uploadThingUploading } = useUploadThing('migrationFiles', {
    onClientUploadComplete: (res) => {
    },
    onUploadError: (error) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Upload failed:', error);
      toast.error('File upload failed. Please try again.');
    },
  });

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = async (files: File[]) => {
    const validFiles = files.filter((file: File) => {
      const validTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/json',
        'text/plain',
        'application/zip',
        'image/png',
        'image/jpeg',
        'image/jpg'
      ];
      return validTypes.includes(file.type) && file.size <= 50 * 1024 * 1024; // 50MB limit
    });

    if (validFiles.length === 0) {
      toast.error('No valid files selected. Please check file types and sizes.');
      return;
    }

    if (validFiles.length !== files.length) {
      toast.warning(`${files.length - validFiles.length} files were rejected due to invalid type or size.`);
    }

    setIsUploading(true);

    try {
      // Upload files to UploadThing
      const uploadResults = await startUpload(validFiles);

      if (uploadResults) {
        // Create file objects with upload results
        const newFiles: UploadedFile[] = uploadResults.map((result, index) => ({
          id: Date.now() + Math.random() + index,
          file: validFiles[index]!,
          name: result.name,
          size: result.size,
          type: validFiles[index]?.type || '',
          url: result.url,
          status: 'uploaded' as const,
          description: `Uploaded ${result.name}`
        }));

        setUploadedFiles(prev => [...prev, ...newFiles]);
        toast.success(`${newFiles.length} file(s) uploaded successfully!`);
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Upload error:', error);
      toast.error('Failed to upload files. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = (fileId: string | number) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.includes('csv')) return 'ri-file-text-line';
    if (type.includes('excel') || type.includes('spreadsheet')) return 'ri-file-excel-2-line';
    if (type.includes('json')) return 'ri-braces-line';
    if (type.includes('zip')) return 'ri-file-zip-line';
    if (type.includes('image')) return 'ri-image-line';
    return 'ri-file-line';
  };

  const handleContinue = () => {
    const uploadedFilesOnly = uploadedFiles.filter(file => file.status === 'uploaded');

    if (uploadedFilesOnly.length === 0) {
      toast.error('Please upload at least one file before continuing.');
      return;
    }

    onFilesUpload(uploadedFilesOnly);
  };

  const supportedFormats = [
    { ext: 'CSV', desc: 'Comma-separated values' },
    { ext: 'Excel', desc: '.xlsx, .xls files' },
    { ext: 'JSON', desc: 'JavaScript Object Notation' },
    { ext: 'ZIP', desc: 'Compressed archives' },
    { ext: 'TXT', desc: 'Plain text files' },
    { ext: 'PNG', desc: 'Screenshot images' }
  ];

  return (
    <div className="p-4 lg:p-8">
      <header className="mb-6 lg:mb-8">
        <h2 className="text-xl lg:text-2xl font-semibold text-white mb-2">Upload Your Data Files</h2>
        <p className="text-gray-400 text-sm lg:text-base">Upload your existing gym data files so our AI can analyze and create a migration plan.</p>
      </header>

      {/* Migration Summary */}
      <div className="bg-gray-800/50 rounded-lg p-4 lg:p-6 mb-6 lg:mb-8">
        <h3 className="text-sm font-medium text-gray-300 mb-4">Migration Request Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="space-y-1">
            <span className="text-gray-500 text-xs uppercase tracking-wide">Previous Software</span>
            <div className="text-white font-medium">{migrationData.previousSoftware}</div>
          </div>
          <div className="space-y-1">
            <span className="text-gray-500 text-xs uppercase tracking-wide">Members</span>
            <div className="text-white font-medium">{migrationData.memberCount}</div>
          </div>
          <div className="space-y-1">
            <span className="text-gray-500 text-xs uppercase tracking-wide">Plans</span>
            <div className="text-white font-medium">{migrationData.planCount}</div>
          </div>
          <div className="space-y-1">
            <span className="text-gray-500 text-xs uppercase tracking-wide">Priority</span>
            <div className={`font-medium capitalize flex items-center gap-1 ${migrationData.urgency === 'urgent' ? 'text-red-400' :
              migrationData.urgency === 'high' ? 'text-orange-400' :
                migrationData.urgency === 'medium' ? 'text-yellow-400' : 'text-green-400'
              }`}>
              <div className={`w-2 h-2 rounded-full ${migrationData.urgency === 'urgent' ? 'bg-red-400' :
                migrationData.urgency === 'high' ? 'bg-orange-400' :
                  migrationData.urgency === 'medium' ? 'bg-yellow-400' : 'bg-green-400'
                }`}></div>
              {migrationData.urgency}
            </div>
          </div>
        </div>
      </div>

      {/* File Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-xl p-6 lg:p-8 text-center transition-all duration-300 ${isUploading || uploadThingUploading
          ? 'border-blue-500 bg-blue-500/5 pointer-events-none' :
          dragActive
            ? 'border-red-500 bg-red-500/5 scale-[1.02]' :
            'border-gray-700 hover:border-gray-600 hover:bg-gray-800/20'
          }`}
        onDragEnter={!isUploading ? handleDrag : undefined}
        onDragLeave={!isUploading ? handleDrag : undefined}
        onDragOver={!isUploading ? handleDrag : undefined}
        onDrop={!isUploading ? handleDrop : undefined}
        role="button"
        tabIndex={0}
        aria-label="File upload area"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleChange}
          accept=".csv,.xlsx,.xls,.json,.txt,.zip,.png,.jpg,.jpeg"
          className="sr-only"
          aria-describedby="file-upload-description"
        />

        {isUploading || uploadThingUploading ? (
          <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
          </div>
        ) : (
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-upload-cloud-2-line text-red-400 text-2xl" aria-hidden="true"></i>
          </div>
        )}

        <h3 className="text-lg font-semibold text-white mb-2">
          {isUploading || uploadThingUploading ? (
            'Uploading files...'
          ) : (
            <>
              Drop your files here, or{' '}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-red-400 hover:text-red-300 focus:text-red-300 underline focus:outline-none focus:ring-2 focus:ring-red-500/50 rounded"
                disabled={isUploading || uploadThingUploading}
              >
                browse
              </button>
            </>
          )}
        </h3>

        <p id="file-upload-description" className="text-gray-400 mb-4 text-sm lg:text-base">
          Maximum file size: 50MB per file
        </p>

        <div className="flex flex-wrap justify-center gap-2">
          {supportedFormats.map(format => (
            <span key={format.ext} className="px-3 py-1.5 bg-gray-800 rounded-full text-xs text-gray-300 border border-gray-700">
              {format.ext}
            </span>
          ))}
        </div>
      </div>

      {/* Supported Formats */}
      <div className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        <div className="bg-gray-800/30 rounded-lg p-4 lg:p-6 border border-gray-700/50">
          <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <i className="ri-file-list-3-line text-gray-400" aria-hidden="true"></i>
            Supported File Types
          </h4>
          <div className="space-y-2">
            {supportedFormats.map(format => (
              <div key={format.ext} className="flex justify-between items-center text-xs">
                <span className="text-gray-300 font-medium">{format.ext}</span>
                <span className="text-gray-500">{format.desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-800/30 rounded-lg p-4 lg:p-6 border border-gray-700/50">
          <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <i className="ri-database-line text-gray-400" aria-hidden="true"></i>
            Common Data Types
          </h4>
          <div className="text-xs text-gray-400 space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Member information and profiles
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Membership plans and pricing
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Payment and billing history
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Attendance and check-in records
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Staff information and schedules
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
              Screenshots of existing software
            </div>
          </div>
        </div>
      </div>

      {/* Uploaded Files */}
      {uploadedFiles.length > 0 && (
        <div className="mt-6 lg:mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">
              Uploaded Files ({uploadedFiles.length})
            </h3>
            <div className="text-sm text-gray-400">
              {uploadedFiles.filter(f => f.status === 'uploaded').length} of {uploadedFiles.length} uploaded
            </div>
          </div>
          <div className="space-y-3">
            {uploadedFiles.map(file => (
              <div key={file.id} className="bg-gray-800/50 rounded-lg p-4 flex items-center justify-between border border-gray-700/50 hover:border-gray-600/50 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    <i className={`${getFileIcon(file.type)} text-gray-400`} aria-hidden="true"></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="text-white font-medium truncate">{file.name}</div>
                      {file.status === 'uploaded' && (
                        <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" aria-label="Uploaded"></div>
                      )}
                    </div>
                    <div className="text-sm text-gray-400">
                      {formatFileSize(file.size)}
                      {file.status === 'uploaded' && (
                        <span className="ml-2 text-green-400">• Uploaded to cloud</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {file.status === 'uploaded' ? (
                    <div className="text-green-400 w-8 h-8 flex items-center justify-center">
                      <i className="ri-check-circle-line" aria-hidden="true"></i>
                    </div>
                  ) : (
                    <button
                      onClick={() => removeFile(file.id)}
                      className="w-8 h-8 bg-red-500/20 hover:bg-red-500/30 focus:bg-red-500/30 rounded-full flex items-center justify-center text-red-400 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500/50"
                      disabled={isUploading || uploadThingUploading}
                      aria-label={`Remove ${file.name}`}
                    >
                      <i className="ri-close-line" aria-hidden="true"></i>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 lg:pt-8 border-t border-gray-800">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
        >
          <i className="ri-arrow-left-line" aria-hidden="true"></i>
          Back
        </button>

        <button
          onClick={handleContinue}
          disabled={uploadedFiles.filter(f => f.status === 'uploaded').length === 0 || isUploading || uploadThingUploading}
          className={`px-6 py-3 font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2 ${uploadedFiles.filter(f => f.status === 'uploaded').length === 0 || isUploading || uploadThingUploading
              ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
              : 'bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white'
            }`}
        >
          {isUploading || uploadThingUploading ? (
            <>
              <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
              Uploading...
            </>
          ) : (
            <>
              Generate Migration Plan
              <i className="ri-arrow-right-line" aria-hidden="true"></i>
            </>
          )}
        </button>
      </div>
    </div>
  );
}