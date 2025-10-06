// Migration file upload component - disabled after schema cleanup
// This was part of the complex migration system that was removed

import React from 'react';

interface MigrationFileUploadProps {
  onFilesSelected?: (files: File[]) => void;
  maxFiles?: number;
}

export default function MigrationFileUpload({ onFilesSelected, maxFiles = 10 }: MigrationFileUploadProps) {
  return (
    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
      <div className="text-gray-500">
        <p>File upload functionality temporarily disabled</p>
        <p className="text-sm mt-2">Migration system has been simplified</p>
      </div>
    </div>
  );
}
