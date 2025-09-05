'use client';

import { useState } from 'react';

export default function PersonalInfo() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: 'John',
    lastName: 'Smith',
    email: 'john.smith@example.com',
    phone: '+1 (555) 123-4567',
    dateOfBirth: '1990-05-15',
    gender: 'Male',
    emergencyContact: 'Jane Smith',
    emergencyPhone: '+1 (555) 987-6543'
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <i className="ri-user-line text-red-500"></i>
          Personal Information
        </h2>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-white text-sm hover:scale-105 transition-all duration-300"
        >
          <i className={`${isEditing ? 'ri-save-line' : 'ri-edit-line'} hover:rotate-12 transition-transform duration-300`}></i>
          {isEditing ? 'Save' : 'Edit'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">First Name</label>
          {isEditing ? (
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => handleInputChange('firstName', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.firstName}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Last Name</label>
          {isEditing ? (
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => handleInputChange('lastName', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.lastName}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
          {isEditing ? (
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.email}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
          {isEditing ? (
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.phone}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Date of Birth</label>
          {isEditing ? (
            <input
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{new Date(formData.dateOfBirth).toLocaleDateString()}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Gender</label>
          {isEditing ? (
            <select
              value={formData.gender}
              onChange={(e) => handleInputChange('gender', e.target.value)}
              className="w-full px-3 py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.gender}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Emergency Contact</label>
          {isEditing ? (
            <input
              type="text"
              value={formData.emergencyContact}
              onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.emergencyContact}</div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Emergency Phone</label>
          {isEditing ? (
            <input
              type="tel"
              value={formData.emergencyPhone}
              onChange={(e) => handleInputChange('emergencyPhone', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.emergencyPhone}</div>
          )}
        </div>
      </div>
    </div>
  );
}