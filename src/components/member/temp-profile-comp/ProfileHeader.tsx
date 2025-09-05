'use client';

import { useState } from 'react';
import ShareProfileModal from './ShareProfileModal';

export default function ProfileHeader() {
  const [isEditing, setIsEditing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  return (
    <>
      <div className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700/50">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              JS
            </div>
            <button className="absolute -bottom-2 -right-2 w-8 h-8 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center text-white border-2 border-gray-600 hover:border-gray-500 transition-all duration-300 hover:scale-110">
              <i className="ri-camera-line text-sm"></i>
            </button>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-4 mb-3">
              <h1 className="text-3xl font-bold text-white">John Smith</h1>
              <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium border border-green-500/30">
                Active Member
              </span>
            </div>
            
            <div className="flex flex-wrap gap-4 text-gray-400 mb-4">
              <div className="flex items-center gap-2">
                <i className="ri-calendar-line"></i>
                <span>Member since Jan 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <i className="ri-map-pin-line"></i>
                <span>Downtown Fitness Center</span>
              </div>
              <div className="flex items-center gap-2">
                <i className="ri-trophy-line"></i>
                <span>12 Goals Achieved</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
              >
                <i className={`${isEditing ? 'ri-save-line' : 'ri-edit-line'} hover:rotate-12 transition-transform duration-300`}></i>
                {isEditing ? 'Save Changes' : 'Edit Profile'}
              </button>
              <button 
                onClick={() => setShowShareModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
              >
                <i className="ri-share-line hover:rotate-12 transition-transform duration-300"></i>
                Share Profile
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-white">156</div>
              <div className="text-sm text-gray-400">Workouts</div>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-green-400">89%</div>
              <div className="text-sm text-gray-400">Attendance</div>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-blue-400">24</div>
              <div className="text-sm text-gray-400">Streak</div>
            </div>
          </div>
        </div>
      </div>

      <ShareProfileModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </>
  );
}