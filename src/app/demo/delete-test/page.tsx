'use client';

import { showDeleteConfirmation, showBulkDeleteConfirmation } from '@/lib/utils/confirmationToast';
import { toast } from 'sonner';

export default function DeleteTestPage() {
    const handleSingleDelete = () => {
        showDeleteConfirmation(
            'Test Plan with Razorpay',
            () => {
                toast.success('Plan deleted successfully and deactivated in Razorpay!');
            },
            {
                message: 'Are you sure you want to delete "Test Plan with Razorpay"? This will also deactivate the plan in Razorpay. This action cannot be undone.',
                confirmText: 'Delete & Deactivate'
            }
        );
    };

    const handleBulkDelete = () => {
        showBulkDeleteConfirmation(
            3,
            'plan',
            'Basic Plan, Premium Plan, Enterprise Plan',
            () => {
                toast.success('3 plans deleted successfully! 2 plans were also deactivated in Razorpay.');
            },
            {
                message: 'Are you sure you want to delete 3 plan(s): Basic Plan, Premium Plan, Enterprise Plan? Plans with Razorpay integration will also be deactivated in Razorpay. This action cannot be undone.',
                confirmText: 'Delete & Deactivate 3 plans'
            }
        );
    };

    const handleStatusToggle = () => {
        showDeleteConfirmation(
            'Bulk Status Change',
            () => {
                toast.success('2 plans activated successfully!');
            },
            {
                title: 'Activate Plans',
                message: 'Are you sure you want to activate 2 selected plan(s)?',
                confirmText: 'Activate',
                variant: 'info'
            }
        );
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-8">Delete Confirmation Test</h1>
                
                <div className="space-y-6">
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                        <h2 className="text-xl font-semibold mb-4">Single Plan Delete</h2>
                        <p className="text-gray-400 mb-4">
                            Test the new toast-based delete confirmation for individual plans.
                        </p>
                        <button
                            onClick={handleSingleDelete}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                        >
                            Delete Plan with Razorpay
                        </button>
                    </div>

                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                        <h2 className="text-xl font-semibold mb-4">Bulk Plan Delete</h2>
                        <p className="text-gray-400 mb-4">
                            Test the new toast-based bulk delete confirmation.
                        </p>
                        <button
                            onClick={handleBulkDelete}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                        >
                            Delete 3 Plans
                        </button>
                    </div>

                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                        <h2 className="text-xl font-semibold mb-4">Status Toggle</h2>
                        <p className="text-gray-400 mb-4">
                            Test the confirmation for status changes.
                        </p>
                        <button
                            onClick={handleStatusToggle}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                        >
                            Activate Plans
                        </button>
                    </div>
                </div>

                <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <h3 className="font-semibold text-blue-400 mb-2">Features Implemented</h3>
                    <ul className="text-sm text-gray-300 space-y-1">
                        <li>✅ Replace window.confirm() with elegant toast confirmations</li>
                        <li>✅ Razorpay plan deactivation on delete</li>
                        <li>✅ Different confirmation messages for Razorpay vs non-Razorpay plans</li>
                        <li>✅ Bulk delete with Razorpay awareness</li>
                        <li>✅ Success messages indicating Razorpay status</li>
                        <li>✅ Improved UX with proper button labels</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}