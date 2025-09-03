'use client';

import { useState } from 'react';

export default function ReferralProgram() {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const referralCode = 'JOHN2024';
  const referralLink = `https://gymapp.com/join?ref=${referralCode}`;
  
  const referralStats = {
    totalReferrals: 5,
    successfulReferrals: 3,
    pendingReferrals: 2,
    totalEarned: 75.00
  };

  const recentReferrals = [
    { name: 'Sarah Johnson', status: 'completed', reward: '$25.00', date: '2024-01-10' },
    { name: 'Mike Chen', status: 'completed', reward: '$25.00', date: '2024-01-05' },
    { name: 'Emma Davis', status: 'pending', reward: '$25.00', date: '2024-01-12' },
  ];

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = (status: string) => {
    return status === 'completed' ? 'text-green-500' : 'text-yellow-500';
  };

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Referral Program</h2>
            <p className="text-gray-400">Earn rewards by inviting friends</p>
          </div>
          
          <button 
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors whitespace-nowrap"
          >
            <i className="ri-user-add-line"></i>
            Invite
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-700/30 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-white">{referralStats.totalReferrals}</p>
            <p className="text-sm text-gray-400">Total Referrals</p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-500">${referralStats.totalEarned}</p>
            <p className="text-sm text-gray-400">Total Earned</p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-red-600/10 to-red-700/10 border border-red-500/20 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <i className="ri-gift-line text-red-500 text-xl"></i>
            <div>
              <p className="font-medium text-white">Earn $25 for each friend</p>
              <p className="text-sm text-gray-400">They get $25 off their first month too!</p>
            </div>
          </div>
          
          <div className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
            <code className="flex-1 text-sm text-white font-mono">{referralCode}</code>
            <button 
              onClick={copyToClipboard}
              className="flex items-center gap-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-white text-sm transition-colors"
            >
              <i className={copied ? 'ri-check-line text-green-500' : 'ri-file-copy-line'}></i>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3">Recent Referrals</h3>
          <div className="space-y-3">
            {recentReferrals.map((referral, index) => (
              <div key={index} className="flex items-center justify-between bg-gray-700/30 rounded-lg p-3">
                <div>
                  <p className="font-medium text-white">{referral.name}</p>
                  <p className="text-sm text-gray-400">{referral.date}</p>
                </div>
                <div className="text-right">
                  <p className={`font-medium ${getStatusColor(referral.status)}`}>
                    {referral.reward}
                  </p>
                  <p className={`text-xs capitalize ${getStatusColor(referral.status)}`}>
                    {referral.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Invite Friends</h3>
              <button 
                onClick={() => setShowInviteModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Referral Link</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={referralLink}
                    readOnly
                    className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white text-sm"
                  />
                  <button 
                    onClick={copyToClipboard}
                    className="px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
                  >
                    <i className="ri-file-copy-line"></i>
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Send via Email</label>
                <textarea 
                  placeholder="Enter email addresses separated by commas"
                  rows={3}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 text-sm resize-none"
                ></textarea>
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowInviteModal(false)}
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-colors"
                >
                  Cancel
                </button>
                <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors">
                  Send Invites
                </button>
              </div>
            </div>
            
            <div className="mt-6 flex items-center justify-center gap-4">
              <span className="text-sm text-gray-400">Share on:</span>
              <div className="flex gap-2">
                <button className="w-8 h-8 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center justify-center text-white transition-colors">
                  <i className="ri-facebook-fill text-sm"></i>
                </button>
                <button className="w-8 h-8 bg-blue-400 hover:bg-blue-500 rounded-lg flex items-center justify-center text-white transition-colors">
                  <i className="ri-twitter-fill text-sm"></i>
                </button>
                <button className="w-8 h-8 bg-green-600 hover:bg-green-700 rounded-lg flex items-center justify-center text-white transition-colors">
                  <i className="ri-whatsapp-fill text-sm"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}