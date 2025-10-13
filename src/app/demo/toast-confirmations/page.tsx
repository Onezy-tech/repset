'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { showDeleteConfirmation, showBulkDeleteConfirmation, showConfirmationToast } from '@/lib/utils/confirmationToast';
import { toast } from 'sonner';

export default function ToastConfirmationsDemo() {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  // Demo plan data
  const mockPlans = [
    { id: '1', name: 'Basic Plan', razorpayPlanId: 'plan_basic123' },
    { id: '2', name: 'Premium Plan', razorpayPlanId: 'plan_premium456' },
    { id: '3', name: 'Enterprise Plan', razorpayPlanId: null },
  ];

  const handleSingleDelete = (plan: typeof mockPlans[0]) => {
    const message = plan.razorpayPlanId 
      ? `Are you sure you want to delete the plan "${plan.name}"? This will also deactivate the plan in Razorpay. This action cannot be undone.`
      : `Are you sure you want to delete the plan "${plan.name}"? This action cannot be undone.`;
        
    showDeleteConfirmation(
      plan.name,
      () => {
        addLog(`✅ Confirmed deletion of "${plan.name}" ${plan.razorpayPlanId ? '(with Razorpay deactivation)' : ''}`);
        toast.success(`Plan "${plan.name}" deleted successfully!`);
      },
      {
        message,
        confirmText: plan.razorpayPlanId ? 'Delete & Deactivate' : 'Delete'
      }
    );
  };

  const handleBulkDelete = () => {
    const selectedPlans = mockPlans;
    const planNames = selectedPlans.map(p => p.name).join(', ');
    const hasRazorpayPlans = selectedPlans.some(p => p.razorpayPlanId);
    
    const message = hasRazorpayPlans
      ? `Are you sure you want to delete ${selectedPlans.length} plan(s): ${planNames}? Plans with Razorpay integration will also be deactivated in Razorpay. This action cannot be undone.`
      : `Are you sure you want to delete ${selectedPlans.length} plan(s): ${planNames}? This action cannot be undone.`;

    showBulkDeleteConfirmation(
      selectedPlans.length,
      'plan',
      planNames,
      () => {
        addLog(`✅ Confirmed bulk deletion of ${selectedPlans.length} plans: ${planNames}`);
        toast.success(`${selectedPlans.length} plans deleted successfully!`);
      },
      {
        message,
        confirmText: hasRazorpayPlans ? `Delete & Deactivate ${selectedPlans.length} plans` : `Delete ${selectedPlans.length} plans`
      }
    );
  };

  const handleStatusToggle = (action: 'activate' | 'deactivate') => {
    const count = 2;
    const actionText = action;
    const actionTextCap = action === 'activate' ? 'Activate' : 'Deactivate';
    
    showConfirmationToast(
      {
        title: `${actionTextCap} Plans`,
        message: `Are you sure you want to ${actionText} ${count} selected plan(s)?`,
        confirmText: actionTextCap,
        cancelText: 'Cancel',
        variant: action === 'activate' ? 'info' : 'warning'
      },
      () => {
        addLog(`✅ Confirmed ${actionText} of ${count} plans`);
        toast.success(`${count} plans ${actionText}d successfully!`);
      }
    );
  };

  const handleCustomConfirmation = () => {
    showConfirmationToast(
      {
        title: 'Custom Action',
        message: 'This is a custom confirmation with info variant. Do you want to proceed?',
        confirmText: 'Yes, Proceed',
        cancelText: 'Not Now',
        variant: 'info'
      },
      () => {
        addLog('✅ Confirmed custom action');
        toast.success('Custom action completed!');
      },
      () => {
        addLog('❌ Cancelled custom action');
        toast.info('Custom action cancelled');
      }
    );
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Toast Confirmations Demo</h1>
          <p className="text-gray-400">
            Test the toast-based confirmation system used in the Plans Table component.
          </p>
        </div>

        {/* Demo Buttons */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Single Plan Deletions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {mockPlans.map((plan) => (
              <div key={plan.id} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <h3 className="font-medium text-white mb-1">{plan.name}</h3>
                <p className="text-sm text-gray-400 mb-2">
                  {plan.razorpayPlanId ? (
                    <>✅ Integrated ({plan.razorpayPlanId})</>
                  ) : (
                    <>❌ Not integrated</>
                  )}
                </p>
                <Button
                  variant="destructive"
                  onClick={() => handleSingleDelete(plan)}
                  className="w-full text-sm"
                >
                  Delete Plan
                </Button>
              </div>
            ))}
          </div>

          <h2 className="text-xl font-semibold mb-4">Bulk Operations</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Button
              variant="destructive"
              onClick={handleBulkDelete}
              className="flex items-center gap-2"
            >
              <i className="ri-delete-bin-line"></i>
              Bulk Delete (3 plans)
            </Button>
            
            <Button
              variant="default"
              onClick={() => handleStatusToggle('activate')}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              <i className="ri-check-line"></i>
              Bulk Activate
            </Button>
            
            <Button
              variant="default"
              onClick={() => handleStatusToggle('deactivate')}
              className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700"
            >
              <i className="ri-pause-line"></i>
              Bulk Deactivate
            </Button>

            <Button
              variant="outline"
              onClick={handleCustomConfirmation}
              className="flex items-center gap-2 border-blue-500 text-blue-400 hover:bg-blue-500/10"
            >
              <i className="ri-question-line"></i>
              Custom Confirmation
            </Button>
          </div>
        </div>

        {/* Action Log */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Action Log</h2>
            <Button
              variant="ghost"
              onClick={clearLogs}
              className="text-gray-400 hover:text-white"
            >
              Clear Log
            </Button>
          </div>
          
          <div className="bg-black border border-gray-700 rounded-lg p-4 max-h-64 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-gray-500 italic">No actions logged yet. Click a button above to test confirmations.</p>
            ) : (
              <div className="space-y-1 font-mono text-sm">
                {logs.map((log, index) => (
                  <div key={index} className="text-gray-300">
                    {log}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Usage Instructions */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mt-6">
          <h2 className="text-xl font-semibold mb-4">Usage Instructions</h2>
          <div className="space-y-4 text-gray-300">
            <div>
              <h3 className="font-medium text-white mb-2">Toast Confirmation Types:</h3>
              <ul className="space-y-2 text-sm">
                <li>• <strong>Danger (Red):</strong> For destructive actions like deletions</li>
                <li>• <strong>Warning (Orange):</strong> For potentially impactful actions like deactivation</li>
                <li>• <strong>Info (Blue):</strong> For regular confirmations like activation</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-medium text-white mb-2">Features:</h3>
              <ul className="space-y-2 text-sm">
                <li>• Context-aware messages based on Razorpay integration status</li>
                <li>• Custom confirmation and cancel button texts</li>
                <li>• Auto-dismiss after timeout (configurable duration)</li>
                <li>• Clean, modern UI that matches the app theme</li>
                <li>• Promise-based API for easy async handling</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}