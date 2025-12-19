'use client';

import { motion } from 'framer-motion';

interface WorkingHoursTableProps {
  workingHours: {
    [key: string]: {
      isOpen: boolean;
      openTime: string;
      closeTime: string;
    };
  };
  onChange: (workingHours: any) => void;
  editable?: boolean;
}

const days = [
  { key: 'monday', label: 'Monday', short: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { key: 'thursday', label: 'Thursday', short: 'Thu' },
  { key: 'friday', label: 'Friday', short: 'Fri' },
  { key: 'saturday', label: 'Saturday', short: 'Sat' },
  { key: 'sunday', label: 'Sunday', short: 'Sun' }
];

export default function WorkingHoursTable({
  workingHours,
  onChange,
  editable = true
}: WorkingHoursTableProps) {
  const updateDay = (day: string, field: string, value: any) => {
    if (!editable) return;
    
    const newHours = {
      ...workingHours,
      [day]: {
        ...workingHours[day],
        [field]: value
      }
    };
    onChange(newHours);
  };

  const formatTime = (time: string) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    if (!hours || !minutes) return time;
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-gray-700/50">
        <h3 className="text-white font-bold">Weekly Schedule</h3>
      </div>
      
      <div className="divide-y divide-gray-700/50">
        {days.map((day, index) => (
          <motion.div
            key={day.key}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-4 min-w-[120px]">
              {editable ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => updateDay(day.key, 'isOpen', !workingHours[day.key]?.isOpen)}
                  className={`w-10 h-5 rounded-full relative transition-all duration-200 ${
                    workingHours[day.key]?.isOpen ? 'bg-green-500' : 'bg-gray-600'
                  }`}
                >
                  <div className={`w-3 h-3 bg-white rounded-full absolute top-1 transition-all duration-200 ${
                    workingHours[day.key]?.isOpen ? 'left-6' : 'left-1'
                  }`} />
                </motion.button>
              ) : (
                <div className={`w-3 h-3 rounded-full ${
                  workingHours[day.key]?.isOpen ? 'bg-green-500' : 'bg-red-500'
                }`} />
              )}
              <span className="text-white font-medium">{day.label}</span>
            </div>

            <div className="flex items-center gap-4">
              {workingHours[day.key]?.isOpen ? (
                editable ? (
                  <>
                    <input
                      type="time"
                      value={workingHours[day.key]?.openTime || '09:00'}
                      onChange={(e) => updateDay(day.key, 'openTime', e.target.value)}
                      className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:border-red-500"
                    />
                    <span className="text-gray-400">to</span>
                    <input
                      type="time"
                      value={workingHours[day.key]?.closeTime || '17:00'}
                      onChange={(e) => updateDay(day.key, 'closeTime', e.target.value)}
                      className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:border-red-500"
                    />
                  </>
                ) : (
                  <span className="text-gray-300 text-sm">
                    {formatTime(workingHours[day.key]?.openTime || '09:00')} - {formatTime(workingHours[day.key]?.closeTime || '17:00')}
                  </span>
                )
              ) : (
                <span className="text-red-400 text-sm">Closed</span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
