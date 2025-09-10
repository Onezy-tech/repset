
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';

interface ImportStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ImportStaffModal({ isOpen, onClose }: ImportStaffModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [validationResults, setValidationResults] = useState<{
    valid: number;
    invalid: number;
    warnings: string[];
    errors: string[];
  } | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length > 0 && files[0] && files[0].type === 'text/csv') {
      setSelectedFile(files[0]);
    } else {
      setSelectedFile(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    } else {
      setSelectedFile(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          // Simulate validation results
          setTimeout(() => {
            setValidationResults({
              valid: 8,
              invalid: 2,
              warnings: [
                'Row 3: Missing phone number',
                'Row 7: Invalid email format for john.doe@example'
              ],
              errors: [
                'Row 5: Required field "name" is missing',
                'Row 9: Invalid role "GUEST" - must be one of: ADMIN, MANAGER, TRAINER, RECEPTION'
              ]
            });
            setIsUploading(false);
          }, 1000);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const downloadTemplate = () => {
    const csvContent = `name,email,phone,role,locations,pay_rate,commission,start_date
Sarah Johnson,sarah@example.com,+1234567890,ADMIN,"Downtown,Northside",65000,0,2024-01-15
Mike Rodriguez,mike@example.com,+1234567891,TRAINER,Downtown,45000,15,2024-01-15
Emily Chen,emily@example.com,+1234567892,RECEPTION,Northside,35000,0,2024-01-15`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'staff_import_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const confirmImport = () => {
    console.log('Importing staff data...');
    // Handle actual import
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Import Staff</h2>
              <p className="text-gray-400 text-sm">Upload a CSV file to bulk import staff members</p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <i className="ri-close-line text-xl"></i>
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Template Download */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-blue-400 font-semibold mb-1">Need a template?</h3>
                  <p className="text-gray-400 text-sm">Download our CSV template with the correct format and sample data.</p>
                </div>
                <button
                  onClick={downloadTemplate}
                  className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors whitespace-nowrap"
                >
                  <i className="ri-download-line mr-2"></i>
                  Download Template
                </button>
              </div>
            </div>

            {/* File Upload */}
            <div className="space-y-4">
              <h3 className="text-white font-semibold">Upload CSV File</h3>

              <div
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${dragActive
                    ? 'border-red-500 bg-red-500/10'
                    : selectedFile
                      ? 'border-green-500 bg-green-500/10'
                      : 'border-gray-600 hover:border-gray-500'
                  }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />

                {selectedFile ? (
                  <div>
                    <i className="ri-file-text-line text-4xl text-green-400 mb-4"></i>
                    <p className="text-green-400 font-semibold mb-2">{selectedFile.name}</p>
                    <p className="text-gray-400 text-sm">File size: {(selectedFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div>
                    <i className="ri-upload-cloud-line text-4xl text-gray-500 mb-4"></i>
                    <p className="text-white font-semibold mb-2">Drop your CSV file here</p>
                    <p className="text-gray-400 text-sm mb-4">or click to browse files</p>
                    <div className="text-xs text-gray-500">
                      Supported format: CSV files only
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Upload Progress */}
            {isUploading && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Processing file...</span>
                  <span className="text-gray-400">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="bg-red-500 h-2 rounded-full transition-all duration-300"
                  />
                </div>
              </motion.div>
            )}

            {/* Validation Results */}
            {validationResults && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-4"
              >
                <h3 className="text-white font-semibold">Validation Results</h3>

                {/* Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                    <div className="text-2xl font-bold text-green-400">{validationResults.valid}</div>
                    <div className="text-green-400 text-sm">Valid Records</div>
                  </div>
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <div className="text-2xl font-bold text-red-400">{validationResults.invalid}</div>
                    <div className="text-red-400 text-sm">Invalid Records</div>
                  </div>
                </div>

                {/* Warnings */}
                {validationResults.warnings.length > 0 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                    <h4 className="text-yellow-400 font-semibold mb-2 flex items-center gap-2">
                      <i className="ri-alert-line"></i>
                      Warnings
                    </h4>
                    <ul className="space-y-1">
                      {validationResults.warnings.map((warning, index) => (
                        <li key={index} className="text-gray-300 text-sm">• {warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Errors */}
                {validationResults.errors.length > 0 && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <h4 className="text-red-400 font-semibold mb-2 flex items-center gap-2">
                      <i className="ri-error-warning-line"></i>
                      Errors
                    </h4>
                    <ul className="space-y-1">
                      {validationResults.errors.map((error, index) => (
                        <li key={index} className="text-gray-300 text-sm">• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}

            {/* Format Guidelines */}
            <div className="bg-gray-800/30 rounded-xl p-4">
              <h3 className="text-white font-semibold mb-3">CSV Format Guidelines</h3>
              <div className="space-y-2 text-sm text-gray-400">
                <div>• <strong className="text-white">name:</strong> Full name (required)</div>
                <div>• <strong className="text-white">email:</strong> Valid email address (required)</div>
                <div>• <strong className="text-white">phone:</strong> Phone number with country code</div>
                <div>• <strong className="text-white">role:</strong> ADMIN, MANAGER, TRAINER, or RECEPTION (required)</div>
                <div>• <strong className="text-white">locations:</strong> Comma-separated gym locations</div>
                <div>• <strong className="text-white">pay_rate:</strong> Monthly salary amount</div>
                <div>• <strong className="text-white">commission:</strong> Commission percentage (0-100)</div>
                <div>• <strong className="text-white">start_date:</strong> YYYY-MM-DD format</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-800">
            <div className="text-sm text-gray-400">
              {selectedFile && `Selected: ${selectedFile.name}`}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
              >
                Cancel
              </button>
              {validationResults ? (
                <button
                  onClick={confirmImport}
                  disabled={validationResults.invalid > 0}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  Import {validationResults.valid} Records
                </button>
              ) : (
                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || isUploading}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  {isUploading ? 'Processing...' : 'Validate & Preview'}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
