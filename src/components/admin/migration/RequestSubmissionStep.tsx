'use client';

import { RequestSubmissionStepProps } from '@/types/migration';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RequestSubmissionStep({ migrationData, uploadedFiles, onBack, migrationRequestId }: RequestSubmissionStepProps) {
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
    }, 1000);
  };

  if (isSubmitted) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="ri-check-line text-green-400 text-2xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Migration Request Submitted!</h2>
          <p className="text-gray-400 mb-6">Your migration request has been successfully submitted to our team.</p>

          <div className="bg-gray-800/50 rounded-lg p-6 max-w-2xl mx-auto text-left">
            <h3 className="text-lg font-semibold text-white mb-4">What happens next?</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-400 text-xs font-bold">1</span>
                </div>
                <div>
                  <div className="font-medium text-white">Superadmin Review</div>
                  <div className="text-gray-400">Our superadmin team will review your request and uploaded files</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-purple-400 text-xs font-bold">2</span>
                </div>
                <div>
                  <div className="font-medium text-white">AI Analysis</div>
                  <div className="text-gray-400">Our AI will analyze your data and create a migration plan</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-orange-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-orange-400 text-xs font-bold">3</span>
                </div>
                <div>
                  <div className="font-medium text-white">Plan Approval</div>
                  <div className="text-gray-400">Superadmin will review and approve the migration plan</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-400 text-xs font-bold">4</span>
                </div>
                <div>
                  <div className="font-medium text-white">Migration Execution</div>
                  <div className="text-gray-400">Your data will be migrated to RepSet once approved</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-4 justify-center">
            <button
              onClick={() => router.push(`/${gymId}/admin/migration/requests`)}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors"
            >
              <i className="ri-list-check-line mr-2"></i>
              Track My Request
            </button>
            <button
              onClick={() => router.push(`/${gymId}/admin/migration`)}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors"
            >
              <i className="ri-add-line mr-2"></i>
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isSubmitting) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Submitting Your Request</h2>
          <p className="text-gray-400">Please wait while we process your migration request...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2">Review & Submit Migration Request</h2>
        <p className="text-gray-400">Please review your migration request details before submitting to our superadmin team.</p>
      </div>

      {/* Request Summary */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Migration Request Summary</h3>
        <div className="bg-gray-800/50 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-3">Request Details</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Title:</span>
                  <div className="text-white font-medium">{migrationData?.title}</div>
                </div>
                <div>
                  <span className="text-gray-500">Previous Software:</span>
                  <div className="text-white font-medium">{migrationData?.previousSoftware}</div>
                </div>
                <div>
                  <span className="text-gray-500">Priority:</span>
                  <div className={`font-medium capitalize ${migrationData?.urgency === 'urgent' ? 'text-red-400' :
                    migrationData?.urgency === 'high' ? 'text-orange-400' :
                      migrationData?.urgency === 'medium' ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                    {migrationData?.urgency}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-3">Data Information</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Estimated Members:</span>
                  <div className="text-white font-medium">{migrationData?.memberCount}</div>
                </div>
                <div>
                  <span className="text-gray-500">Membership Plans:</span>
                  <div className="text-white font-medium">{migrationData?.planCount}</div>
                </div>
                <div>
                  <span className="text-gray-500">Uploaded Files:</span>
                  <div className="text-white font-medium">{uploadedFiles?.length || 0} files</div>
                </div>
              </div>
            </div>
          </div>

          {migrationData?.dataDescription && (
            <div className="mt-6 pt-6 border-t border-gray-700">
              <h4 className="text-sm font-medium text-gray-300 mb-2">Data Description</h4>
              <p className="text-gray-400 text-sm">{migrationData.dataDescription}</p>
            </div>
          )}

          {migrationData?.additionalNotes && (
            <div className="mt-4">
              <h4 className="text-sm font-medium text-gray-300 mb-2">Additional Notes</h4>
              <p className="text-gray-400 text-sm">{migrationData.additionalNotes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Uploaded Files */}
      {uploadedFiles && uploadedFiles.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-white mb-4">Uploaded Files ({uploadedFiles.length})</h3>
          <div className="space-y-3">
            {uploadedFiles?.map((file, index) => (
              <div key={file.id || index} className="bg-gray-800/50 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center">
                    <i className={`${file.type?.includes('csv') ? 'ri-file-text-line' :
                      file.type?.includes('excel') || file.type?.includes('spreadsheet') ? 'ri-file-excel-2-line' :
                        file.type?.includes('json') ? 'ri-braces-line' :
                          file.type?.includes('zip') ? 'ri-file-zip-line' :
                            file.type?.includes('image') ? 'ri-image-line' :
                              'ri-file-line'
                      } text-gray-400`}></i>
                  </div>
                  <div>
                    <div className="text-white font-medium">{file.name}</div>
                    <div className="text-sm text-gray-400">
                      {file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown size'}
                    </div>
                  </div>
                </div>
                <div className="text-green-400">
                  <i className="ri-check-circle-line"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Important Notice */}
      <div className="mb-8 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            <i className="ri-information-line text-blue-400 text-sm"></i>
          </div>
          <div>
            <h4 className="text-blue-400 font-medium mb-1">Important Notice</h4>
            <p className="text-gray-300 text-sm">
              Once submitted, your migration request will be reviewed by our superadmin team.
              The AI analysis and migration plan generation will be handled by the superadmin.
              You'll be able to track the progress of your request in the requests section.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between pt-6 border-t border-gray-800">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
        >
          <i className="ri-arrow-left-line mr-2"></i>
          Back to Files
        </button>

        <button
          onClick={handleSubmitRequest}
          className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
        >
          <i className="ri-send-plane-line mr-2"></i>
          Submit Migration Request
        </button>
      </div>
    </div>
  );
}