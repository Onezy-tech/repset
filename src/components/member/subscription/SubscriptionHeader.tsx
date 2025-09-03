'use client';

import { useState } from 'react';

export default function SubscriptionHeader() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-8 border border-gray-700/50">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Membership & Billing</h1>
            <p className="text-gray-400">Manage your membership plan and billing information</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-400">Current Plan</p>
              <p className="text-xl font-bold text-red-500">Premium Plus</p>
            </div>
            
            <button 
              onClick={() => setShowUpgradeModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 rounded-xl text-white font-semibold hover:scale-105 transition-all duration-300 whitespace-nowrap"
            >
              <i className="ri-vip-crown-line"></i>
              Upgrade Plan
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Next Billing</p>
            <p className="text-lg font-semibold text-white">Jan 15, 2024</p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Monthly Cost</p>
            <p className="text-lg font-semibold text-white">$49.99</p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Member Since</p>
            <p className="text-lg font-semibold text-white">Mar 2023</p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className="text-lg font-semibold text-green-500">Active</p>
            </div>
          </div>
        </div>
      </div>

      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Upgrade Plan</h3>
              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            <p className="text-gray-400 mb-6">Choose your new plan to unlock more features</p>
            
            <div className="space-y-3">
              <div className="p-4 border border-gray-600 rounded-xl hover:border-red-500 cursor-pointer transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-white">Elite</p>
                    <p className="text-sm text-gray-400">$79.99/month</p>
                  </div>
                  <i className="ri-vip-crown-2-line text-yellow-500"></i>
                </div>
              </div>
              
              <div className="p-4 border border-gray-600 rounded-xl hover:border-red-500 cursor-pointer transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-white">Professional</p>
                    <p className="text-sm text-gray-400">$99.99/month</p>
                  </div>
                  <i className="ri-vip-diamond-line text-purple-500"></i>
                </div>
              </div>
            </div>
            
            <button className="w-full mt-6 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors">
              Continue Upgrade
            </button>
          </div>
        </div>
      )}
    </>
  );
}