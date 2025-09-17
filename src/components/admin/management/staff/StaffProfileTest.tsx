'use client';

import { api } from '@/trpc';
import { useState } from 'react';
import { toast } from 'sonner';

/**
 * Test component to verify staff profile loading functionality
 * This can be used to debug ID mapping issues
 */
export default function StaffProfileTest({ gymId }: { gymId: string }) {
    const [testStaffId, setTestStaffId] = useState('');
    const [testResults, setTestResults] = useState<any>(null);

    // Fetch staff list to get available IDs
    const { data: staffResponse } = api.gym.staff.getStaff.useQuery(
        { gymId, limit: 10 },
        { enabled: !!gymId }
    );

    // Test staff profile fetching
    const { data: profileResponse, isLoading, error, refetch } = api.gym.enhancedStaff.getStaffProfile.useQuery(
        { staffId: testStaffId },
        {
            enabled: !!testStaffId,
            onSuccess: (data) => {
                setTestResults({
                    success: true,
                    data: data,
                    timestamp: new Date().toISOString()
                });
                toast.success('Staff profile loaded successfully!');
            },
            onError: (error) => {
                setTestResults({
                    success: false,
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
                toast.error('Failed to load staff profile');
            }
        }
    );

    const staff = staffResponse?.data?.staff || [];

    const testStaffProfile = (staffId: string) => {
        setTestStaffId(staffId);
        setTestResults(null);
    };

    return (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-white font-bold mb-4">Staff Profile Loading Test</h3>

            {/* Available Staff */}
            <div className="mb-6">
                <h4 className="text-gray-300 font-semibold mb-2">Available Staff Members:</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                    {staff.map((member) => (
                        <div key={member.id} className="bg-gray-800 p-3 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-white font-medium">
                                        {member.user.name || member.user.email}
                                    </div>
                                    <div className="text-gray-400 text-sm">
                                        User ID: {member.user.id}
                                    </div>
                                    <div className="text-gray-400 text-sm">
                                        Staff Profile ID: {member.staffProfileId || 'None'}
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => testStaffProfile(member.user.id)}
                                        className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm"
                                    >
                                        Test User ID
                                    </button>
                                    {member.staffProfileId && (
                                        <button
                                            onClick={() => testStaffProfile(member.staffProfileId!)}
                                            className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-sm"
                                        >
                                            Test Profile ID
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Manual Test */}
            <div className="mb-6">
                <h4 className="text-gray-300 font-semibold mb-2">Manual Test:</h4>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={testStaffId}
                        onChange={(e) => setTestStaffId(e.target.value)}
                        placeholder="Enter staff ID to test"
                        className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white"
                    />
                    <button
                        onClick={() => refetch()}
                        disabled={!testStaffId || isLoading}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg disabled:opacity-50"
                    >
                        {isLoading ? 'Testing...' : 'Test'}
                    </button>
                </div>
            </div>

            {/* Test Results */}
            {testResults && (
                <div className="mb-4">
                    <h4 className="text-gray-300 font-semibold mb-2">Test Results:</h4>
                    <div className={`p-4 rounded-lg ${testResults.success ? 'bg-green-900/20 border border-green-500/30' : 'bg-red-900/20 border border-red-500/30'}`}>
                        <div className="text-sm text-gray-400 mb-2">
                            Tested ID: {testStaffId} at {testResults.timestamp}
                        </div>
                        {testResults.success ? (
                            <div>
                                <div className="text-green-400 font-medium mb-2">✅ Success!</div>
                                <pre className="text-xs text-gray-300 bg-gray-800 p-2 rounded overflow-auto max-h-40">
                                    {JSON.stringify(testResults.data, null, 2)}
                                </pre>
                            </div>
                        ) : (
                            <div>
                                <div className="text-red-400 font-medium mb-2">❌ Failed!</div>
                                <div className="text-red-300 text-sm">
                                    {testResults.error}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Current Loading State */}
            {isLoading && (
                <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500 mx-auto mb-2"></div>
                    <div className="text-gray-400">Testing staff profile loading...</div>
                </div>
            )}
        </div>
    );
}