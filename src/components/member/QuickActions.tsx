
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function QuickActions() {
  const [showMeasurementModal, setShowMeasurementModal] = useState(false);
  const [measurementType, setMeasurementType] = useState<'WEIGHT' | 'BODY_FAT' | 'MUSCLE_MASS'>('WEIGHT');
  const [measurementValue, setMeasurementValue] = useState('');

  const quickActions = [
    {
      id: 'measurement',
      title: 'Record Measurement',
      description: 'Track your progress',
      icon: 'ri-scales-line',
      color: 'from-blue-600/10 to-blue-800/10 border-blue-600/20',
      iconColor: 'text-blue-400',
      action: () => setShowMeasurementModal(true)
    },
    {
      id: 'routine',
      title: 'View Routine',
      description: 'Check workout plan',
      icon: 'ri-fitness-line',
      color: 'from-green-600/10 to-green-800/10 border-green-600/20',
      iconColor: 'text-green-400',
      action: () => console.log('View Routine')
    },
    {
      id: 'diet',
      title: 'View Diet',
      description: 'See meal plan',
      icon: 'ri-restaurant-line',
      color: 'from-purple-600/10 to-purple-800/10 border-purple-600/20',
      iconColor: 'text-purple-400',
      action: () => console.log('View Diet')
    },
    {
      id: 'class',
      title: 'Register for Class',
      description: 'Book fitness class',
      icon: 'ri-calendar-event-line',
      color: 'from-orange-600/10 to-orange-800/10 border-orange-600/20',
      iconColor: 'text-orange-400',
      action: () => console.log('Register for Class')
    },
    {
      id: 'invoice',
      title: 'Download Invoice',
      description: 'Get payment receipt',
      icon: 'ri-download-line',
      color: 'from-indigo-600/10 to-indigo-800/10 border-indigo-600/20',
      iconColor: 'text-indigo-400',
      action: () => console.log('Download Invoice')
    },
    {
      id: 'profile',
      title: 'Update Profile',
      description: 'Edit your details',
      icon: 'ri-user-line',
      color: 'from-pink-600/10 to-pink-800/10 border-pink-600/20',
      iconColor: 'text-pink-400',
      action: () => console.log('Update Profile')
    },
    {
      id: 'support',
      title: 'Contact Support',
      description: 'Get help & assistance',
      icon: 'ri-customer-service-line',
      color: 'from-yellow-600/10 to-yellow-800/10 border-yellow-600/20',
      iconColor: 'text-yellow-400',
      action: () => console.log('Contact Support')
    }
  ];

  const handleRecordMeasurement = () => {
    if (!measurementValue.trim()) return;

    console.log('Recording measurement:', {
      type: measurementType,
      value: parseFloat(measurementValue)
    });

    // Reset form
    setMeasurementValue('');
    setShowMeasurementModal(false);
  };

  const getMeasurementUnit = (type: string) => {
    switch (type) {
      case 'WEIGHT':
        return 'kg';
      case 'BODY_FAT':
      case 'MUSCLE_MASS':
        return '%';
      default:
        return '';
    }
  };

  return (
    <>
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Quick Actions</h2>
          <i className="ri-flashlight-line text-red-400 text-lg"></i>
        </div>

        <div className="space-y-3">
          {quickActions.map((action, index) => (
            <motion.button
              key={action.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={action.action}
              className={`w-full flex items-center space-x-4 p-3 bg-gradient-to-r ${action.color} border rounded-lg hover:bg-opacity-80 transition-all duration-200`}
            >
              <div className={`w-10 h-10 flex items-center justify-center ${action.iconColor} text-lg`}>
                <i className={action.icon}></i>
              </div>
              <div className="flex-1 text-left">
                <div className="font-semibold text-white text-sm">{action.title}</div>
                <div className="text-xs text-gray-400">{action.description}</div>  
              </div>
              <i className="ri-arrow-right-s-line text-gray-400"></i>
            </motion.button>
          ))}
        </div>

        {/* Today's Stats */}
        <div className="mt-6 pt-6 border-t border-gray-800">
          <h3 className="text-sm font-semibold text-gray-300 mb-3">Today's Activity</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-800/30 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-red-400">2h 15m</div>
              <div className="text-xs text-gray-400">Workout Time</div>
            </div>
            <div className="bg-gray-800/30 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-green-400">420</div>
              <div className="text-xs text-gray-400">Calories Burned</div>
            </div>
          </div>
        </div>

        {/* Motivation Quote */}
        <div className="mt-6 p-4 bg-gradient-to-r from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg">
          <div className="flex items-start space-x-3">
            <i className="ri-heart-pulse-line text-red-400 text-lg mt-1"></i>
            <div>
              <div className="text-sm text-white font-medium mb-1">
                "Success is what comes after you stop making excuses."
              </div>
              <div className="text-xs text-gray-400">Daily Motivation</div>
            </div>
          </div>
        </div>
      </div>

      {/* Record Measurement Modal */}
      <AnimatePresence>
        {showMeasurementModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowMeasurementModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-gray-900 rounded-xl border border-gray-800 p-6 w-full max-w-sm mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-white">Record Measurement</h3>
                <button
                  onClick={() => setShowMeasurementModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Measurement Type
                  </label>
                  <select
                    value={measurementType}
                    onChange={(e) => setMeasurementType(e.target.value as 'WEIGHT' | 'BODY_FAT' | 'MUSCLE_MASS')}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="WEIGHT">Weight</option>
                    <option value="BODY_FAT">Body Fat %</option>
                    <option value="MUSCLE_MASS">Muscle Mass %</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Value ({getMeasurementUnit(measurementType)})
                  </label>
                  <input
                    type="number"
                    value={measurementValue}
                    onChange={(e) => setMeasurementValue(e.target.value)}
                    placeholder={`Enter ${measurementType.toLowerCase().replace('_', ' ')} value`}
                    step="0.1"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3">
                  <i className="ri-information-line mr-1"></i>
                  This measurement will be recorded with today's date and added to your progress tracking.
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handleRecordMeasurement}
                    disabled={!measurementValue.trim()}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    Record
                  </button>
                  <button
                    onClick={() => setShowMeasurementModal(false)}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
