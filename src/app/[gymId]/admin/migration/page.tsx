'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import FileUploadStep from '../../../../components/admin/migration/FileUploadStep';
import MigrationRequestForm from '../../../../components/admin/migration/MigrationRequestForm';
import MigrationStateIndicator from '../../../../components/admin/migration/MigrationStateIndicator';
import RequestSubmissionStep from '../../../../components/admin/migration/RequestSubmissionStep';

import { usePersistentMigrationState } from '../../../../hooks/usePersistentMigrationState';
import { api } from '../../../../trpc';
import { MigrationData, UploadedFile } from '../../../../types/migration';

export default function MigrationPage() {
  const params = useParams();
  const gymId = params?.gymId as string;

  // Use persistent state management
  const {
    currentStep,
    migrationData,
    uploadedFiles,
    migrationRequestId,
    setCurrentStep,
    setMigrationData,
    setUploadedFiles,
    setMigrationRequestId,
    clearState,
    hasSavedState,
    getLastSavedTime,
  } = usePersistentMigrationState(gymId);

  const [showRestorePrompt, setShowRestorePrompt] = useState(false);

  // tRPC mutations
  const createMigrationMutation = api.migration.create.useMutation();
  const addFilesMutation = api.migration.addFiles.useMutation();

  // TODO: Add beforeunload warning for unsaved progress

  // Check for saved state on component mount
  useEffect(() => {
    if (hasSavedState() && currentStep === 1 && !migrationData) {
      setShowRestorePrompt(true);
    }
  }, [hasSavedState, currentStep, migrationData]);

  const handleFormSubmit = async (data: MigrationData) => {
    try {
      // Save form data immediately
      setMigrationData(data);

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
      setCurrentStep(2);
      toast.success('Migration request created! Now upload your files.');
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Error creating migration request:', error);
      toast.error('Failed to create migration request. Please try again.');
    }
  };

  const handleFilesUpload = async (files: UploadedFile[]) => {
    if (files.length === 0) return;

    try {
      // Save uploaded files immediately
      setUploadedFiles(files);

      // Transform files to match API schema - now with real uploaded URLs
      const fileData = files.map(file => ({
        originalFileName: file.name,
        uploadedFileName: file.name,
        fileUrl: file.url, // Real UploadThing URL
        fileType: getFileTypeFromMime(file.type) as any,
        fileSizeBytes: file.size, // Changed from BigInt(file.size) to file.size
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

      setCurrentStep(3);
      toast.success('Files uploaded successfully!');
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Error adding files:', error);
      toast.error('Failed to save file information. Please try again.');
    }
  };

  const handleMigrationComplete = () => {
    // Clear all saved state when migration is successfully completed
    clearState();
    toast.success('Migration request submitted successfully!');
  };

  const handleRestoreState = () => {
    setShowRestorePrompt(false);
    toast.success('Previous session restored successfully!');
  };

  const handleStartFresh = () => {
    clearState();
    setShowRestorePrompt(false);
    toast.info('Starting fresh migration request.');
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
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Header */}
        <header className="mb-8 lg:mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                <i className="ri-database-2-line text-red-400 text-xl" aria-hidden="true"></i>
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-white">Data Migration</h1>
                <p className="text-gray-400 text-sm lg:text-base">Move your existing gym data into RepSet seamlessly</p>
              </div>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="bg-gray-900/50 backdrop-blur rounded-xl p-4 lg:p-6 border border-gray-800">
            {/* Mobile Progress */}
            <div className="block sm:hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-gray-300">Step {currentStep} of {steps.length}</span>
                <span className="text-xs text-gray-500">{Math.round((currentStep / steps.length) * 100)}% Complete</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2 mb-4">
                <div
                  className="bg-red-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(currentStep / steps.length) * 100}%` }}
                ></div>
              </div>
              <div className="text-center">
                <h3 className="text-white font-medium">{steps[currentStep - 1]?.title}</h3>
                <p className="text-gray-400 text-sm">{steps[currentStep - 1]?.description}</p>
              </div>
            </div>

            {/* Desktop Progress */}
            <div className="hidden sm:flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all duration-200 ${currentStep >= step.number
                        ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/25'
                        : 'border-gray-600 text-gray-400 hover:border-gray-500'
                        }`}
                      role="img"
                      aria-label={`Step ${step.number}: ${step.title}`}
                    >
                      {currentStep > step.number ? (
                        <i className="ri-check-line" aria-hidden="true"></i>
                      ) : (
                        step.number
                      )}
                    </div>
                    <div className="mt-3 text-center max-w-24">
                      <div className={`text-sm font-medium transition-colors ${currentStep >= step.number ? 'text-white' : 'text-gray-400'
                        }`}>
                        {step.title}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{step.description}</div>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-4 transition-colors duration-300 ${currentStep > step.number ? 'bg-red-500' : 'bg-gray-700'
                      }`}></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Restore State Prompt */}
        {showRestorePrompt && (
          <div className="mb-6 bg-blue-900/20 border border-blue-500/30 rounded-xl p-4 lg:p-6 animate-in slide-in-from-top-2 duration-300">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <i className="ri-history-line text-blue-400 text-xl" aria-hidden="true"></i>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-white mb-2">
                  Previous Session Found
                </h3>
                <p className="text-gray-300 mb-4 text-sm lg:text-base">
                  We found a previous migration request in progress.
                  {getLastSavedTime() && (
                    <span className="text-blue-400 block sm:inline"> Last saved: {getLastSavedTime()}</span>
                  )}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleRestoreState}
                    className="px-4 py-2.5 bg-blue-500 hover:bg-blue-600 focus:bg-blue-600 focus:ring-2 focus:ring-blue-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center"
                  >
                    <i className="ri-refresh-line mr-2" aria-hidden="true"></i>
                    Continue Previous Session
                  </button>
                  <button
                    onClick={handleStartFresh}
                    className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center"
                  >
                    <i className="ri-add-line mr-2" aria-hidden="true"></i>
                    Start Fresh
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Auto-save Indicator */}
        <MigrationStateIndicator
          hasSavedState={hasSavedState() && !showRestorePrompt}
          lastSavedTime={getLastSavedTime()}
          currentStep={currentStep}
        />

        {/* Step Content */}
        <main className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 shadow-2xl">
          {currentStep === 1 && (
            <MigrationRequestForm
              onSubmit={handleFormSubmit}
              initialData={migrationData}
              gymId={gymId}
            />
          )}
          {currentStep === 2 && migrationData && (
            <FileUploadStep
              migrationData={migrationData}
              onFilesUpload={handleFilesUpload}
              onBack={() => setCurrentStep(1)}
              existingFiles={uploadedFiles}
            />
          )}
          {currentStep === 3 && migrationData && (
            <RequestSubmissionStep
              migrationData={migrationData}
              uploadedFiles={uploadedFiles}
              onBack={() => setCurrentStep(2)}
              migrationRequestId={migrationRequestId}
              onComplete={handleMigrationComplete}
            />
          )}
        </main>
      </div>
    </div>

  );
}