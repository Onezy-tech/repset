'use client';

import { useState } from 'react';

export default function CurrentPlan() {
  const [showCancelModal, setShowCancelModal] = useState(false);

  const features = [
    { name: 'Unlimited Gym Access', included: true },
    { name: 'Personal Training Sessions', included: true, limit: '4/month' },
    { name: 'Group Classes', included: true },
    { name: 'Nutrition Consulting', included: true },
    { name: 'Progress Tracking', included: true },
    { name: 'Mobile App Access', included: true },
    { name: 'Guest Passes', included: true, limit: '2/month' },
    { name: 'Premium Equipment Access', included: true },
  ];

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center">
              <i className="ri-vip-crown-line text-white text-xl"></i>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Premium Plus Plan</h2>
              <p className="text-gray-400">Your current membership</p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-2xl font-bold text-white">$49.99</p>
            <p className="text-sm text-gray-400">per month</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-700/30 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <i className="ri-calendar-line text-red-500"></i>
              <h3 className="font-semibold text-white">Billing Cycle</h3>
            </div>
            <p className="text-gray-300">Monthly subscription</p>
            <p className="text-sm text-gray-400">Next billing: January 15, 2024</p>
          </div>
          
          <div className="bg-gray-700/30 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <i className="ri-time-line text-green-500"></i>
              <h3 className="font-semibold text-white">Plan Status</h3>
            </div>
            <p className="text-green-400 font-medium">Active</p>
            <p className="text-sm text-gray-400">Auto-renewal enabled</p>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold text-white mb-4">Plan Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-gray-300">{feature.name}</span>
                {feature.limit && (
                  <span className="text-xs bg-red-600/20 text-red-400 px-2 py-1 rounded-full">
                    {feature.limit}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors">
            Upgrade Plan
          </button>
          <button className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium transition-colors">
            Change Billing
          </button>
          <button 
            onClick={() => setShowCancelModal(true)}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-gray-300 font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Cancel Subscription</h3>
              <button 
                onClick={() => setShowCancelModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <div className="mb-6">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <i className="ri-alert-line text-yellow-500"></i>
                  <p className="font-medium text-yellow-500">Before you cancel</p>
                </div>
                <p className="text-sm text-gray-300">You'll lose access to all premium features at the end of your current billing period.</p>
              </div>
              
              <p className="text-gray-400 mb-4">Your subscription will remain active until January 15, 2024.</p>
              
              <div className="space-y-3">
                <label className="flex items-center gap-3">
                  <input type="radio" name="reason" className="text-red-500" />
                  <span className="text-gray-300">Too expensive</span>
                </label>
                <label className="flex items-center gap-3">
                  <input type="radio" name="reason" className="text-red-500" />
                  <span className="text-gray-300">Not using enough</span>
                </label>
                <label className="flex items-center gap-3">
                  <input type="radio" name="reason" className="text-red-500" />
                  <span className="text-gray-300">Technical issues</span>
                </label>
                <label className="flex items-center gap-3">
                  <input type="radio" name="reason" className="text-red-500" />
                  <span className="text-gray-300">Other</span>
                </label>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium transition-colors"
              >
                Keep Plan
              </button>
              <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors">
                Cancel Subscription
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}