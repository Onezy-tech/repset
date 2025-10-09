'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import FileUploadStep from '../../../../components/admin/migration/FileUploadStep';
import MigrationRequestForm from '../../../../components/admin/migration/MigrationRequestForm';
import RequestSubmissionStep from '../../../../components/admin/migration/RequestSubmissionStep';
import { api } from '../../../../trpc';
import { MigrationData, UploadedFile } from '../../../../types/migration';

export default function MigrationPage() {
  const params = useParams();
  const gymId = params?.gymId as string;

  const [currentStep, setCurrentStep] = useState(1);
  const [migrationData, setMigrationData] = useState<MigrationData | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [migrationRequestId, setMigrationRequestId] = useState<string>('');

  // tRPC mutations
  const createMigrationMutation = api.migration.create.useMutation();
  const addFilesMutation = api.migration.addFiles.useMutation();

  const handleFormSubmit = async (data: MigrationData) => {
    try {
      // Transform form data to match API schema
      const migrationRequest = await createMigrationMutation.mutateAsync({
        title: data.title,
        description: data.dataDescription,
        previousSoftwareName: data.previousSoftware,
        expectedMemberCount: parseInt(data.memberCount),
        expectedPlanCount: parseInt(data.planCount),
        additionalNotes: data.additionalNotes,
        priority: data.urgency.toUpperCase() as any, // Convert to enum format
        gymId: gymId
      });

      setMigrationRequestId(migrationRequest.id);
      setMigrationData(data);
      setCurrentStep(2);
      toast.success('Migration request created! Now upload your files.');
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error creating migration request:', error);
      toast.error('Failed to create migration request. Please try again.');
    }
  };

  const handleFilesUpload = async (files: UploadedFile[]) => {
    if (files.length === 0) return;

    try {
      // Transform files to match API schema - now with real uploaded URLs
      const fileData = files.map(file => ({
        originalFileName: file.name,
        uploadedFileName: file.name,
        fileUrl: file.url, // Real UploadThing URL
        fileType: getFileTypeFromMime(file.type) as any,
        fileSizeBytes: BigInt(file.size),
        mimeType: file.type,
        description: file.description || `Uploaded file: ${file.name}`,
        containsMembers: false, // Could be determined by AI later
        containsPlans: false,
        containsPayments: false,
        containsClasses: false,
      }));

      await addFilesMutation.mutateAsync({
        migrationRequestId,
        files: fileData
      });

      setUploadedFiles(files);
      setCurrentStep(3);
      toast.success('Files uploaded successfully!');
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error adding files:', error);
      toast.error('Failed to save file information. Please try again.');
    }
  };

  // Helper function to convert MIME type to enum
  const getFileTypeFromMime = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return 'IMAGE';
    if (mimeType === 'application/pdf') return 'PDF';
    if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType === 'text/csv') return 'SPREADSHEET';
    if (mimeType === 'application/json') return 'JSON';
    if (mimeType === 'text/plain') return 'TEXT';
    if (mimeType === 'application/sql') return 'DATABASE';
    return 'OTHER';
  };

  const steps = [
    { number: 1, title: 'Migration Request', description: 'Fill in migration details' },
    { number: 2, title: 'Upload Data', description: 'Upload your existing data files' },
    { number: 3, title: 'Submit Request', description: 'Submit for superadmin review' }
  ];

  return (

    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-database-2-line text-red-400 text-xl"></i>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Data Migration</h1>
              <p className="text-gray-400">Move your existing gym data into RepSet seamlessly</p>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="bg-gray-900/50 backdrop-blur rounded-xl p-6 border border-gray-800">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={step.number} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 ${currentStep >= step.number
                      ? 'bg-red-500 border-red-500 text-white'
                      : 'border-gray-600 text-gray-400'
                      }`}>
                      {currentStep > step.number ? (
                        <i className="ri-check-line"></i>
                      ) : (
                        step.number
                      )}
                    </div>
                    <div className="mt-2 text-center">
                      <div className={`text-sm font-medium ${currentStep >= step.number ? 'text-white' : 'text-gray-400'
                        }`}>
                        {step.title}
                      </div>
                      <div className="text-xs text-gray-500">{step.description}</div>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-4 ${currentStep > step.number ? 'bg-red-500' : 'bg-gray-700'
                      }`}></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800">
          {currentStep === 1 && (
            <MigrationRequestForm onSubmit={handleFormSubmit} />
          )}
          {currentStep === 2 && migrationData && (
            <FileUploadStep
              migrationData={migrationData}
              onFilesUpload={handleFilesUpload}
              onBack={() => setCurrentStep(1)}
            />
          )}
          {currentStep === 3 && migrationData && (
            <RequestSubmissionStep
              migrationData={migrationData}
              uploadedFiles={uploadedFiles}
              onBack={() => setCurrentStep(2)}
              migrationRequestId={migrationRequestId}
            />
          )}
        </div>
      </div>
    </div>

  );
}