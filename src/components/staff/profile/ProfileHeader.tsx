
'use client';

import { useState } from 'react';

export default function ProfileHeader() {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
            <i className="ri-user-line text-2xl text-white"></i>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Sarah Johnson</h1>
            <p className="text-gray-400">Senior Fitness Trainer</p>
            <div className="flex items-center space-x-4 mt-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100/10 text-green-400 border border-green-500/20">
                <i className="ri-checkbox-circle-line mr-1"></i>
                Active
              </span>
              <span className="text-sm text-gray-400">Employee ID: #EMP-2024</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-edit-line mr-2"></i>
            {isEditing ? 'Save Changes' : 'Edit Profile'}
          </button>
          <button className="inline-flex items-center px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer">
            <i className="ri-camera-line mr-2"></i>
            Change Photo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Years Experience</p>
              <p className="text-white text-xl font-semibold">5.2</p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-trophy-line text-blue-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Client Rating</p>
              <p className="text-white text-xl font-semibold">4.9</p>
            </div>
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-star-line text-yellow-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Classes This Month</p>
              <p className="text-white text-xl font-semibold">84</p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-calendar-check-line text-green-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Clients</p>
              <p className="text-white text-xl font-semibold">32</p>
            </div>
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-line text-purple-400"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
