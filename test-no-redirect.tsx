// Test component to verify gym access doesn't redirect on errors
"use client";

import { GymAccessGuard } from "@/components/gym/GymAccessGuard";
import { useState } from "react";

export default function TestNoRedirect() {
  const [gymId, setGymId] = useState("cmfst2gfd0023ph0utkmyvl16");
  
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Test: No Redirect on Gym Access Errors</h1>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Control Panel</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Gym ID to Test:</label>
              <input
                type="text"
                value={gymId}
                onChange={(e) => setGymId(e.target.value)}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white"
                placeholder="Enter gym ID"
              />
            </div>
            
            <div className="text-sm text-gray-400">
              <p>• With the original code, errors would redirect to /gym/pending?error=check_failed</p>
              <p>• With the updated code, errors should show inline with user controls</p>
              <p>• Users can choose to retry, continue anyway, or go to dashboard</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold text-white">Gym Access Test Results</h2>
            <p className="text-sm text-gray-400">Testing gym ID: {gymId}</p>
          </div>
          
          <div className="min-h-[400px]">
            <GymAccessGuard gymId={gymId} allowRedirection={false}>
              <div className="p-6">
                <div className="text-center">
                  <i className="ri-check-line text-green-400 text-4xl mb-3"></i>
                  <h3 className="text-xl font-semibold text-white mb-2">Access Granted!</h3>
                  <p className="text-green-400">Successfully accessed gym without any redirects.</p>
                  <p className="text-gray-400 text-sm mt-4">
                    This message appears when gym access is successful and no errors occurred.
                  </p>
                </div>
              </div>
            </GymAccessGuard>
          </div>
        </div>
        
        <div className="mt-6 bg-blue-900/20 border border-blue-800 rounded-lg p-4">
          <h3 className="text-blue-400 font-semibold mb-2">Expected Behavior:</h3>
          <ul className="text-sm text-blue-300 space-y-1">
            <li>• If gym access fails, you should see an error dialog with options to retry, continue, or go to dashboard</li>
            <li>• No automatic redirects to /gym/pending should occur</li>
            <li>• Users have control over how to handle the error</li>
            <li>• The page stays on the current route unless user explicitly chooses to navigate</li>
          </ul>
        </div>
      </div>
    </div>
  );
}