'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface QueriedMember {
    id: string;
    name: string;
    phone: string;
    email?: string | null;
    notes?: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export default function QueriedMembersTab() {
    const params = useParams();
    const gymId = params?.gymId as string;
    const [editingMember, setEditingMember] = useState<QueriedMember | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [search, setSearch] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [page, setPage] = useState(1);
    const limit = 12;

    const { data: queriedMembersData, isLoading, refetch } = api.gym.queriedMembers.getAll.useQuery(
        {
            gymId,
            search: search || undefined,
            startDate: startDate ? new Date(startDate) : undefined,
            endDate: endDate ? new Date(endDate) : undefined,
            page,
            limit,
        },
        { enabled: !!gymId }
    );

    const queriedMembers = queriedMembersData?.data?.data || [];
    const pagination = queriedMembersData?.data?.pagination;

    const updateMutation = api.gym.queriedMembers.update.useMutation({
        onSuccess: () => {
            toast.success('Queried member updated successfully');
            refetch();
            setShowEditModal(false);
            setEditingMember(null);
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to update queried member');
        },
    });

    const deleteMutation = api.gym.queriedMembers.delete.useMutation({
        onSuccess: () => {
            toast.success('Queried member deleted successfully');
            refetch();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to delete queried member');
        },
    });

    const requeryMutation = api.gym.queriedMembers.requery.useMutation({
        onSuccess: () => {
            toast.success('Requery sent successfully via email and WhatsApp');
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to send requery');
        },
    });

    const handleRequery = (id: string) => {
        requeryMutation.mutate({ id, gymId });
    };

    const handleDelete = (id: string) => {
        if (confirm('Are you sure you want to delete this queried member?')) {
            deleteMutation.mutate({ id });
        }
    };

    const handleEdit = (member: QueriedMember) => {
        setEditingMember(member);
        setShowEditModal(true);
    };

    const handleSaveEdit = () => {
        if (!editingMember) return;

        updateMutation.mutate({
            id: editingMember.id,
            name: editingMember.name,
            phone: editingMember.phone,
            email: editingMember.email || undefined,
            notes: editingMember.notes || undefined,
        });
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Search and Filters */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Search</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name, phone, or email..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                            />
                        </div>
                    </div>

                    {/* Start Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">From Date</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                    </div>

                    {/* End Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">To Date</label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                    </div>
                </div>

                {/* Clear Filters */}
                {(search || startDate || endDate) && (
                    <div className="mt-4">
                        <button
                            onClick={() => {
                                setSearch('');
                                setStartDate('');
                                setEndDate('');
                                setPage(1);
                            }}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
                        >
                            <i className="ri-close-line mr-2"></i>
                            Clear Filters
                        </button>
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between">
                <div className="text-gray-400 text-sm">
                    {pagination ? `${pagination.total} total queried member${pagination.total !== 1 ? 's' : ''}` : `${queriedMembers.length} queried member${queriedMembers.length !== 1 ? 's' : ''}`}
                </div>
                {pagination && (
                    <div className="text-gray-500 text-sm">
                        Page {pagination.page} of {pagination.totalPages}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {queriedMembers.length === 0 ? (
                    <div className="col-span-full text-center py-12 bg-gray-900/50 rounded-2xl border border-gray-800">
                        <i className="ri-user-search-line text-5xl text-gray-600 mb-4"></i>
                        <p className="text-gray-400">No queried members found</p>
                    </div>
                ) : (
                    queriedMembers.map((member: QueriedMember) => (
                        <motion.div
                            key={member.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <h3 className="text-lg font-semibold text-white mb-2">{member.name}</h3>

                                    <div className="space-y-1 text-sm">
                                        <div className="flex items-center gap-2 text-gray-400">
                                            <i className="ri-phone-line"></i>
                                            <span>{member.phone}</span>
                                        </div>
                                        {member.email && (
                                            <div className="flex items-center gap-2 text-gray-400">
                                                <i className="ri-mail-line"></i>
                                                <span>{member.email}</span>
                                            </div>
                                        )}
                                        {member.notes && (
                                            <div className="flex items-start gap-2 text-gray-400 mt-2">
                                                <i className="ri-file-text-line mt-0.5"></i>
                                                <span>{member.notes}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2 text-gray-500 text-xs mt-2">
                                            <i className="ri-calendar-line"></i>
                                            <span>Added {new Date(member.createdAt).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => handleRequery(member.id)}
                                        disabled={requeryMutation.isPending}
                                        className="p-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg transition-colors disabled:opacity-50"
                                        title="Send Requery"
                                    >
                                        <i className="ri-mail-send-line"></i>
                                    </button>

                                    <button
                                        onClick={() => handleEdit(member)}
                                        className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors"
                                        title="Edit"
                                    >
                                        <i className="ri-edit-line"></i>
                                    </button>

                                    <button
                                        onClick={() => handleDelete(member.id)}
                                        className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
                                        title="Delete"
                                    >
                                        <i className="ri-delete-bin-line"></i>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-4">
                    <div className="text-sm text-gray-400">
                        Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage(page - 1)}
                            disabled={page === 1}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <i className="ri-arrow-left-line"></i>
                        </button>

                        <div className="flex items-center gap-1">
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                                .filter(p => {
                                    // Show first page, last page, current page, and pages around current
                                    return p === 1 ||
                                        p === pagination.totalPages ||
                                        (p >= page - 1 && p <= page + 1);
                                })
                                .map((p, idx, arr) => (
                                    <>
                                        {idx > 0 && arr[idx - 1] !== p - 1 && (
                                            <span key={`ellipsis-${p}`} className="px-2 text-gray-500">...</span>
                                        )}
                                        <button
                                            key={p}
                                            onClick={() => setPage(p)}
                                            className={`px-4 py-2 rounded-lg transition-colors ${p === page
                                                ? 'bg-red-500 text-white'
                                                : 'bg-gray-800 hover:bg-gray-700 text-white'
                                                }`}
                                        >
                                            {p}
                                        </button>
                                    </>
                                ))}
                        </div>

                        <button
                            onClick={() => setPage(page + 1)}
                            disabled={page === pagination.totalPages}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <i className="ri-arrow-right-line"></i>
                        </button>
                    </div>
                </div>
            )}

            {showEditModal && editingMember && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full mx-4"
                    >
                        <h3 className="text-xl font-bold text-white mb-4">Edit Queried Member</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Name</label>
                                <input
                                    type="text"
                                    value={editingMember.name}
                                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Phone</label>
                                <input
                                    type="text"
                                    value={editingMember.phone}
                                    onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Email (Optional)</label>
                                <input
                                    type="email"
                                    value={editingMember.email || ''}
                                    onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
                                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Notes</label>
                                <textarea
                                    value={editingMember.notes || ''}
                                    onChange={(e) => setEditingMember({ ...editingMember, notes: e.target.value })}
                                    rows={3}
                                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 mt-6">
                            <button
                                onClick={handleSaveEdit}
                                disabled={updateMutation.isPending}
                                className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50"
                            >
                                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingMember(null);
                                }}
                                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
