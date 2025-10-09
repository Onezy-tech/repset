'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '../../../../../trpc';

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

export default function MigrationRequestsPage() {
  const params = useParams();
  const router = useRouter();
  const gymId = params?.gymId as string;

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch migration requests from API
  const { data: requestsData, isLoading, error } = api.migration.getMyRequests.useQuery({
    status: statusFilter === 'all' ? undefined : statusFilter as any,
    page: 1,
    limit: 50,
  });

  const handleViewRequest = (requestId: string) => {
    router.push(`/${gymId}/admin/migration/requests/${requestId}`);
  };

  const handleCreateNew = () => {
    router.push(`/${gymId}/admin/migration`);
  };

  // Filter requests based on search and status
  const allRequests = requestsData?.requests || [];
  const filteredRequests = allRequests.filter(request => {
    const matchesSearch = searchQuery === '' ||
      request.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.previousSoftwareName?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  if (isLoading) {
    return (

      <div className="min-h-screen bg-gray-950 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-white">Loading migration requests...</span>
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
    const config = priorityConfig[priority];

    return (
      <div className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        {config.label}
      </div>
    );
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
  };

  return (

    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-list-check-line text-red-400 text-xl"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Migration Requests</h1>
                <p className="text-gray-400">Track your data migration requests and their progress</p>
              </div>
            </div>
            <button
              onClick={handleCreateNew}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <i className="ri-add-line text-lg"></i>
              New Migration Request
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gray-900/50 backdrop-blur rounded-xl p-6 border border-gray-800 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg"></i>
                <input
                  type="text"
                  placeholder="Search by title or previous software..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
            <div className="w-full md:w-64">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="all">All Statuses</option>
                {Object.entries(statusConfig).map(([status, config]) => (
                  <option key={status} value={status}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results */}
        {filteredRequests.length === 0 ? (
          <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-12 text-center">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="ri-file-list-line text-gray-400 text-2xl"></i>
            </div>
            {allRequests.length === 0 ? (
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  No migration requests yet
                </h3>
                <p className="text-gray-400 mb-6">
                  Get started by creating your first migration request to move your gym data to RepSet.
                </p>
                <button
                  onClick={handleCreateNew}
                  className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors flex items-center gap-2 mx-auto"
                >
                  <i className="ri-add-line"></i>
                  Create First Migration Request
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  No requests match your filters
                </h3>
                <p className="text-gray-400">
                  Try adjusting your search query or filter criteria.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800">
            <div className="p-6 border-b border-gray-800">
              <h2 className="text-lg font-semibold text-white">
                Migration Requests ({filteredRequests.length})
              </h2>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {filteredRequests.map((request) => (
                  <div key={request.id} className="bg-gray-800/50 rounded-lg p-6 border border-gray-700">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-database-2-line text-gray-400 text-xl"></i>
                          </div>
                          <div className="flex-1">
                            <h3 className="text-white font-semibold mb-1">{request.title}</h3>
                            <p className="text-gray-400 text-sm mb-2">{request.description}</p>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span>From: <span className="text-gray-300">{request.previousSoftwareName}</span></span>
                              <span>•</span>
                              <span>{request.expectedMemberCount} members</span>
                              <span>•</span>
                              <span>{request.expectedPlanCount} plans</span>
                              <span>•</span>
                              <span>{request.uploadedFiles?.length || 0} files</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        <div className="flex items-center gap-3">
                          <StatusBadge status={request.status} />
                          <PriorityBadge priority={request.priority} />
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-sm text-gray-300">{formatDate(request.createdAt)}</div>
                            <div className="text-xs text-gray-500">Created</div>
                          </div>

                          <button
                            onClick={() => handleViewRequest(request.id)}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                          >
                            <i className="ri-eye-line"></i>
                            View Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Info Notice */}
        {filteredRequests.length > 0 && (
          <div className="mt-6 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <i className="ri-information-line text-blue-400 text-sm"></i>
              </div>
              <div>
                <h4 className="text-blue-400 font-medium mb-1">Migration Process</h4>
                <p className="text-gray-300 text-sm">
                  After submitting your request, our superadmin team will review your files and run AI analysis to extract your gym data.
                  You'll receive updates via email and in-app notifications throughout the process.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>

  );
}
