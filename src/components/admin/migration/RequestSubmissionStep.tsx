'use client';

import { RequestSubmissionStepProps } from '@/types/migration';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RequestSubmissionStep({ migrationData, uploadedFiles, onBack, migrationRequestId, onComplete }: RequestSubmissionStepProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const params = useParams();
  const router = useRouter();
  const gymId = params?.gymId as string;

  const handleSubmitRequest = async () => {
    setIsSubmitting(true);

    // The request is already submitted when we created it, just show success
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      // Call the completion handler to clear saved state
      onComplete?.();
    }, 1000);
  };

  if (isSubmitted) {
    return (
      <div className="p-4 lg:p-8">
        <div className="text-center py-8 lg:py-12">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 animate-in zoom-in-50 duration-500">
            <i className="ri-check-line text-green-400 text-3xl" aria-hidden="true"></i>
          </div>
          <h2 className="text-xl lg:text-2xl font-semibold text-white mb-3">Migration Request Submitted!</h2>
          <p className="text-gray-400 mb-8 text-sm lg:text-base max-w-md mx-auto">Your migration request has been successfully submitted to our team.</p>

          <div className="bg-gray-800/50 rounded-lg p-4 lg:p-6 max-w-3xl mx-auto text-left border border-gray-700/50">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <i className="ri-roadmap-line text-gray-400" aria-hidden="true"></i>
              What happens next?
            </h3>
            <div className="space-y-4 text-sm lg:text-base text-gray-300">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-400 text-sm font-bold">1</span>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-white mb-1">Superadmin Review</div>
                  <div className="text-gray-400 leading-relaxed">Our superadmin team will review your request and uploaded files</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-purple-400 text-sm font-bold">2</span>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-white mb-1">AI Analysis</div>
                  <div className="text-gray-400 leading-relaxed">Our AI will analyze your data and create a migration plan</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-orange-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-orange-400 text-sm font-bold">3</span>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-white mb-1">Plan Approval</div>
                  <div className="text-gray-400 leading-relaxed">Superadmin will review and approve the migration plan</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-green-400 text-sm font-bold">4</span>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-white mb-1">Migration Execution</div>
                  <div className="text-gray-400 leading-relaxed">Your data will be migrated to RepSet once approved</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => router.push(`/${gymId}/admin/migration/requests`)}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              <i className="ri-list-check-line" aria-hidden="true"></i>
              Track My Request
            </button>
            <button
              onClick={() => router.push(`/${gymId}/admin/migration`)}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              <i className="ri-add-line" aria-hidden="true"></i>
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isSubmitting) {
    return (
      <div className="p-4 lg:p-8">
        <div className="text-center py-8 lg:py-12">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <div className="w-10 h-10 border-2 border-red-400 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
          </div>
          <h2 className="text-xl lg:text-2xl font-semibold text-white mb-3">Submitting Your Request</h2>
          <p className="text-gray-400 text-sm lg:text-base">Please wait while we process your migration request...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8">
      <header className="mb-6 lg:mb-8">
        <h2 className="text-xl lg:text-2xl font-semibold text-white mb-2">Review & Submit Migration Request</h2>
        <p className="text-gray-400 text-sm lg:text-base">Please review your migration request details before submitting to our superadmin team.</p>
      </header>

      {/* Request Summary */}
      <section className="mb-8 lg:mb-10">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <i className="ri-file-text-line text-gray-400" aria-hidden="true"></i>
          Migration Request Summary
        </h3>
        <div className="bg-gray-800/50 rounded-lg p-4 lg:p-6 border border-gray-700/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-4 flex items-center gap-2">
                <i className="ri-settings-line text-gray-400" aria-hidden="true"></i>
                Request Details
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Title</span>
                  <div className="text-white font-medium">{migrationData?.title}</div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Previous Software</span>
                  <div className="text-white font-medium">{migrationData?.previousSoftware}</div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Priority</span>
                  <div className={`font-medium capitalize flex items-center gap-2 ${migrationData?.urgency === 'urgent' ? 'text-red-400' :
                    migrationData?.urgency === 'high' ? 'text-orange-400' :
                      migrationData?.urgency === 'medium' ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                    <div className={`w-2 h-2 rounded-full ${migrationData?.urgency === 'urgent' ? 'bg-red-400' :
                      migrationData?.urgency === 'high' ? 'bg-orange-400' :
                        migrationData?.urgency === 'medium' ? 'bg-yellow-400' : 'bg-green-400'
                      }`}></div>
                    {migrationData?.urgency}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-4 flex items-center gap-2">
                <i className="ri-database-line text-gray-400" aria-hidden="true"></i>
                Data Information
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Estimated Members</span>
                  <div className="text-white font-medium">{migrationData?.memberCount}</div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Membership Plans</span>
                  <div className="text-white font-medium">{migrationData?.planCount}</div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs uppercase tracking-wide">Uploaded Files</span>
                  <div className="text-white font-medium flex items-center gap-2">
                    {uploadedFiles?.length || 0} files
                    {(uploadedFiles?.length || 0) > 0 && (
                      <i className="ri-check-circle-line text-green-400" aria-hidden="true"></i>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {migrationData?.dataDescription && (
            <div className="mt-6 pt-6 border-t border-gray-700">
              <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                <i className="ri-file-list-line text-gray-400" aria-hidden="true"></i>
                Data Description
              </h4>
              <p className="text-gray-400 text-sm leading-relaxed bg-gray-900/30 rounded-lg p-3">
                {migrationData.dataDescription}
              </p>
            </div>
          )}

          {migrationData?.additionalNotes && (
            <div className="mt-4">
              <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                <i className="ri-sticky-note-line text-gray-400" aria-hidden="true"></i>
                Additional Notes
              </h4>
              <p className="text-gray-400 text-sm leading-relaxed bg-gray-900/30 rounded-lg p-3">
                {migrationData.additionalNotes}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Uploaded Files */}
      {uploadedFiles && uploadedFiles.length > 0 && (
        <section className="mb-8 lg:mb-10">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <i className="ri-folder-line text-gray-400" aria-hidden="true"></i>
            Uploaded Files ({uploadedFiles.length})
          </h3>
          <div className="space-y-3">
            {uploadedFiles?.map((file, index) => (
              <div key={file.id || index} className="bg-gray-800/50 rounded-lg p-4 flex items-center justify-between border border-gray-700/50 hover:border-gray-600/50 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    <i className={`${file.type?.includes('csv') ? 'ri-file-text-line' :
                      file.type?.includes('excel') || file.type?.includes('spreadsheet') ? 'ri-file-excel-2-line' :
                        file.type?.includes('json') ? 'ri-braces-line' :
                          file.type?.includes('zip') ? 'ri-file-zip-line' :
                            file.type?.includes('image') ? 'ri-image-line' :
                              'ri-file-line'
                      } text-gray-400`} aria-hidden="true"></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-white font-medium truncate">{file.name}</div>
                    <div className="text-sm text-gray-400">
                      {file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown size'}
                    </div>
                  </div>
                </div>
                <div className="text-green-400 flex-shrink-0">
                  <i className="ri-check-circle-line text-xl" aria-label="File uploaded successfully"></i>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Important Notice */}
      <div className="mb-8 lg:mb-10 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3">
          <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
            <i className="ri-information-line text-blue-400" aria-hidden="true"></i>
          </div>
          <div className="flex-1">
            <h4 className="text-blue-400 font-medium mb-2 text-sm lg:text-base">Important Notice</h4>
            <p className="text-gray-300 text-sm lg:text-base leading-relaxed">
              Once submitted, your migration request will be reviewed by our superadmin team.
              The AI analysis and migration plan generation will be handled by the superadmin.
              You'll be able to track the progress of your request in the requests section.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 lg:pt-8 border-t border-gray-800">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
        >
          <i className="ri-arrow-left-line" aria-hidden="true"></i>
          Back to Files
        </button>

        <button
          onClick={handleSubmitRequest}
          className="px-6 py-3 bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
        >
          <i className="ri-send-plane-line" aria-hidden="true"></i>
          Submit Migration Request
        </button>
      </div>
    </div>
  );
}