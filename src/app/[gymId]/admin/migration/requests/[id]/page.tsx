'use client';

import { useParams, useRouter } from 'next/navigation';
import { api } from '../../../../../../trpc';


// Mock timeline data - would come from API status updates
const getTimelineFromRequest = (request: {
  createdAt: Date;
  status: string;
  processedAt?: Date | null;
  completedAt?: Date | null;
}) => [
    {
      step: 'Request Submitted',
      description: 'Migration request submitted by admin',
      completedAt: request.createdAt,
      status: 'completed'
    },
    {
      step: 'Initial Review',
      description: 'Superadmin team reviewing request and files',
      completedAt: request.status === 'PROCESSING' || request.status === 'COMPLETED' ? request.processedAt : null,
      status: request.status === 'PENDING' ? 'pending' : 'completed'
    },
    {
      step: 'AI Analysis',
      description: 'AI analyzing uploaded files and creating migration plan',
      completedAt: request.status === 'COMPLETED' ? request.processedAt : null,
      status: request.status === 'PROCESSING' ? 'current' : request.status === 'COMPLETED' ? 'completed' : 'pending'
    },
    {
      step: 'Plan Review',
      description: 'Migration specialist reviewing AI-generated plan',
      completedAt: null,
      status: 'pending'
    },
    {
      step: 'Plan Approval',
      description: 'Final approval and scheduling of migration',
      completedAt: null,
      status: 'pending'
    },
    {
      step: 'Data Migration',
      description: 'Executing the migration process',
      completedAt: request.status === 'COMPLETED' ? request.completedAt : null,
      status: request.status === 'COMPLETED' ? 'completed' : 'pending'
    }
  ];

const statusConfig = {
  PENDING: {
    label: 'Pending Review',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/20',
    icon: 'ri-time-line',
    description: 'Submitted and waiting for superadmin review'
  },
  PROCESSING: {
    label: 'AI Processing',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    icon: 'ri-robot-line',
    description: 'AI is analyzing your uploaded files'
  },
  REVIEWING: {
    label: 'Plan Review',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
    icon: 'ri-eye-line',
    description: 'Superadmin is reviewing the migration plan'
  },
  COMPLETED: {
    label: 'Completed',
    color: 'text-green-400',
    bgColor: 'bg-green-500/20',
    icon: 'ri-check-double-line',
    description: 'Migration completed successfully'
  },
  FAILED: {
    label: 'Failed',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    icon: 'ri-close-circle-line',
    description: 'Migration encountered errors'
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'text-gray-400',
    bgColor: 'bg-gray-500/20',
    icon: 'ri-close-line',
    description: 'Migration request was cancelled'
  }
};

const priorityConfig = {
  LOW: { label: 'Low', color: 'text-gray-400', bgColor: 'bg-gray-500/20' },
  NORMAL: { label: 'Normal', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' },
  HIGH: { label: 'High', color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
  URGENT: { label: 'Urgent', color: 'text-red-400', bgColor: 'bg-red-500/20' }
};

export default function MigrationRequestDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const gymId = params?.gymId as string;
  const requestId = params?.id as string;

  // Get request details from API
  const { data: request, isLoading, error } = api.migration.getById.useQuery({ id: requestId });

  // Extract data from parsedData for easier access
  const requestData = request ? {
    ...request,
    priority: (request.parsedData as any)?.priority || 'NORMAL',
    previousSoftwareName: (request.parsedData as any)?.previousSoftwareName,
    expectedMemberCount: (request.parsedData as any)?.expectedMemberCount,
    expectedPlanCount: (request.parsedData as any)?.expectedPlanCount,
    additionalNotes: (request.parsedData as any)?.additionalNotes,
    uploadedFiles: (request.parsedData as any)?.files || [],
    dataDescription: (request.parsedData as any)?.description
  } : null;

  if (isLoading) {
    return (

      <div className="min-h-screen bg-gray-950 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-white">Loading request details...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!requestData) {
    return (

      <div className="min-h-screen bg-gray-950 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-12 text-center">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="ri-file-list-line text-gray-400 text-2xl"></i>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Request Not Found</h3>
            <p className="text-gray-400 mb-6">The migration request you're looking for doesn't exist or has been removed.</p>
            <button
              onClick={() => router.push(`/${gymId}/admin/migration/requests`)}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors"
            >
              <i className="ri-arrow-left-line mr-2"></i>
              Back to Requests
            </button>
          </div>
        </div>
      </div>
    );
  }

  const StatusBadge = ({ status }: { status: keyof typeof statusConfig }) => {
    const config = statusConfig[status];
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${config.bgColor} ${config.color}`}>
        <i className={`${config.icon} text-sm`}></i>
        {config.label}
      </div>
    );
  };

  const PriorityBadge = ({ priority }: { priority: keyof typeof priorityConfig }) => {
    const config = priorityConfig[priority] || priorityConfig.NORMAL;
    return (
      <div className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        {config.label}
      </div>
    );
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType === 'SPREADSHEET' || fileType === 'TEXT') return 'ri-file-text-line';
    if (fileType === 'IMAGE') return 'ri-image-line';
    if (fileType === 'JSON') return 'ri-braces-line';
    if (fileType === 'PDF') return 'ri-file-pdf-line';
    return 'ri-file-line';
  };

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push(`/${gymId}/admin/migration/requests`)}
              className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-colors"
            >
              <i className="ri-arrow-left-line text-lg"></i>
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-database-2-line text-red-400 text-xl"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{requestData.title}</h1>
                <p className="text-gray-400">Migration Request Details</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <StatusBadge status={requestData.status} />
            <PriorityBadge priority={requestData.priority} />
            <span className="text-gray-400 text-sm">
              Created {formatDate(requestData.createdAt)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Request Details */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Request Details</h2>

              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Previous Software</h3>
                  <p className="text-white">{requestData.previousSoftwareName || 'Not specified'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Estimated Members</h3>
                  <p className="text-white">{requestData.expectedMemberCount?.toLocaleString() || 'Not specified'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Membership Plans</h3>
                  <p className="text-white">{requestData.expectedPlanCount || 'Not specified'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Files Uploaded</h3>
                  <p className="text-white">{requestData.uploadedFiles?.length || 0}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-300 mb-2">Data to be Migrated</h3>
                  <p className="text-gray-400">{requestData.dataDescription || 'No description provided'}</p>
                </div>

                {requestData.additionalNotes && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-300 mb-2">Additional Notes</h3>
                    <p className="text-gray-400">{requestData.additionalNotes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Uploaded Files */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Uploaded Files ({requestData.uploadedFiles?.length || 0})</h2>

              <div className="space-y-3">
                {requestData.uploadedFiles?.map((file: any, index: number) => (
                  <div key={index} className="bg-gray-800/50 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center">
                        <i className={`${getFileIcon(file.fileType)} text-gray-400`}></i>
                      </div>
                      <div>
                        <div className="text-white font-medium">{file.originalFileName}</div>
                        <div className="text-sm text-gray-400">{file.description}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {formatFileSize(Number(file.fileSizeBytes))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-green-400">
                        <i className="ri-check-circle-line"></i>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Progress Timeline */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Migration Progress</h2>

              <div className="space-y-4">
                {getTimelineFromRequest(requestData).map((step, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${step.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                      step.status === 'current' ? 'bg-blue-500/20 text-blue-400' :
                        'bg-gray-700 text-gray-500'
                      }`}>
                      {step.status === 'completed' ? (
                        <i className="ri-check-line text-sm"></i>
                      ) : (
                        <div className={`w-3 h-3 rounded-full ${step.status === 'current' ? 'bg-blue-400' : 'bg-gray-500'
                          }`}></div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-sm font-medium ${step.status === 'completed' ? 'text-white' :
                        step.status === 'current' ? 'text-blue-400' :
                          'text-gray-500'
                        }`}>
                        {step.step}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">{step.description}</p>
                      {step.completedAt && (
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(step.completedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Info */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Quick Info</h2>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Request ID:</span>
                  <span className="text-white font-mono text-sm">#{requestData.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Assigned to:</span>
                  <span className="text-white">Superadmin Team</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className="text-white">{statusConfig[requestData.status]?.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Last Updated:</span>
                  <span className="text-white text-sm">{formatDate(requestData.updatedAt)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Actions</h2>

              <div className="space-y-3">
                <button className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2">
                  <i className="ri-download-line"></i>
                  Download Files
                </button>
                <button className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2">
                  <i className="ri-message-3-line"></i>
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  );
}