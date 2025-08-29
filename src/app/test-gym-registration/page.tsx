'use client';

import { useState } from 'react';
import { api } from '@/trpc/provider';
import { toast } from 'sonner';

export default function TestGymRegistrationPage() {
  const [formData, setFormData] = useState({
    name: 'Test Gym',
    address: '123 Test Street, Test City, Test State, 12345, India',
    description: 'This is a test gym for testing the registration functionality.',
    phone: '+91 9876543210',
    email: 'test@testgym.com',
    website: 'https://testgym.com',
    timezone: 'Asia/Kolkata',
  });

  const createGymMutation = api.gym.create.createGym.useMutation({
    onSuccess: (result) => {
      console.log('Gym created successfully:', result);
      toast.success('🎉 Test gym registered successfully!');
    },
    onError: (error) => {
      console.error('Gym creation failed:', error);
      toast.error(`Failed to register gym: ${error.message}`);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      ...formData,
      workingHours: [
        { day: 'Monday', open: '06:00', close: '22:00', isOpen: true },
        { day: 'Tuesday', open: '06:00', close: '22:00', isOpen: true },
        { day: 'Wednesday', open: '06:00', close: '22:00', isOpen: true },
        { day: 'Thursday', open: '06:00', close: '22:00', isOpen: true },
        { day: 'Friday', open: '06:00', close: '22:00', isOpen: true },
        { day: 'Saturday', open: '08:00', close: '20:00', isOpen: true },
      ],
      amenities: ['Cardio Equipment', 'Weight Training', 'Personal Training'],
    };

    console.log('Submitting test gym:', payload);
    await createGymMutation.mutateAsync(payload);
  };

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Test Gym Registration</h1>
        
        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg p-6 space-y-4">
          <div>
            <label className="block text-white font-medium mb-2">Gym Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Address</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
              rows={3}
              required
            />
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-medium mb-2">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Website</label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
            />
          </div>

          <button
            type="submit"
            disabled={createGymMutation.isPending}
            className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {createGymMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Creating Test Gym...
              </>
            ) : (
              'Create Test Gym'
            )}
          </button>
        </form>

        {createGymMutation.data && (
          <div className="mt-6 bg-green-800 rounded-lg p-4">
            <h2 className="text-green-400 font-semibold mb-2">Success!</h2>
            <pre className="text-green-300 text-sm overflow-auto">
              {JSON.stringify(createGymMutation.data, null, 2)}
            </pre>
          </div>
        )}

        {createGymMutation.error && (
          <div className="mt-6 bg-red-800 rounded-lg p-4">
            <h2 className="text-red-400 font-semibold mb-2">Error</h2>
            <p className="text-red-300 text-sm">{createGymMutation.error.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}