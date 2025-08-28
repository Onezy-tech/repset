'use client';

import { useState } from 'react';
import { useUploadThing } from '@/lib/uploadthing';
import { toast } from 'sonner';

export default function TestUploadPage() {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);

  const { startUpload, isUploading } = useUploadThing('gymLogo');

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploading(true);
      toast.info('Starting upload...');
      
      try {
        const res = await startUpload([file]);
        if (res?.[0]) {
          setUploadedFiles(prev => [...prev, res[0].url]);
          toast.success('Upload successful!');
        }
      } catch (error: any) {
        console.error('Upload error:', error);
        toast.error(`Upload failed: ${error.message || 'Unknown error'}`);
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">UploadThing Test</h1>
        
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Upload Test</h2>
          
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            disabled={uploading || isUploading}
            className="mb-4 text-white"
          />
          
          {(uploading || isUploading) && (
            <div className="flex items-center gap-2 text-blue-400">
              <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin"></div>
              Uploading...
            </div>
          )}
        </div>

        {uploadedFiles.length > 0 && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Uploaded Files</h2>
            <div className="grid grid-cols-1 gap-4">
              {uploadedFiles.map((url, index) => (
                <div key={index} className="border border-gray-700 rounded-lg p-4">
                  <img
                    src={url}
                    alt={`Uploaded ${index + 1}`}
                    className="w-full h-48 object-cover rounded-lg mb-2"
                  />
                  <p className="text-gray-400 text-sm break-all">{url}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}