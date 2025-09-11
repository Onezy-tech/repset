
'use client';

export default function WeeklySchedule() {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const hours = Array.from({ length: 14 }, (_, i) => i + 6); // 6 AM to 7 PM

  const shifts = [
    { day: 1, startHour: 8, duration: 8, type: 'Floor Supervision', color: 'bg-blue-600' },
    { day: 2, startHour: 6, duration: 4, type: 'Morning Classes', color: 'bg-green-600' },
    { day: 2, startHour: 14, duration: 6, type: 'Evening Shift', color: 'bg-blue-600' },
    { day: 3, startHour: 10, duration: 6, type: 'Personal Training', color: 'bg-purple-600' },
    { day: 4, startHour: 7, duration: 9, type: 'Full Day Shift', color: 'bg-blue-600' },
    { day: 5, startHour: 15, duration: 5, type: 'Evening Classes', color: 'bg-green-600' },
    { day: 6, startHour: 9, duration: 4, type: 'Weekend Special', color: 'bg-orange-600' },
  ];

  const formatTime = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  };

  const getShiftForTimeSlot = (day: number, hour: number) => {
    return shifts.find(shift => 
      shift.day === day && 
      hour >= shift.startHour && 
      hour < shift.startHour + shift.duration
    );
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <div className="grid grid-cols-8 gap-2">
        {/* Time column header */}
        <div className="text-gray-400 text-sm font-medium py-3">Time</div>
        
        {/* Day headers */}
        {days.map((day, index) => (
          <div key={`day-header-${index}`} className="text-center py-3">
            <div className="text-white font-semibold">{day.slice(0, 3)}</div>
            <div className="text-gray-400 text-sm">{new Date(2024, 0, index + 7).getDate()}</div>
          </div>
        ))}

        {/* Time slots */}
        {hours.map(hour => (
          <div key={`hour-row-${hour}`} className="contents">
            {/* Time label */}
            <div className="text-gray-400 text-sm py-4 border-r border-gray-700">
              {formatTime(hour)}
            </div>
            
            {/* Day columns */}
            {days.map((_, dayIndex) => {
              const shift = getShiftForTimeSlot(dayIndex, hour);
              const isShiftStart = shift && hour === shift.startHour;
              
              return (
                <div
                  key={`slot-${dayIndex}-${hour}`}
                  className={`min-h-12 border-b border-gray-700 relative ${
                    shift ? shift.color : 'hover:bg-gray-700'
                  } transition-colors cursor-pointer`}
                >
                  {isShiftStart && (
                    <div className="absolute inset-0 p-1 text-white text-xs">
                      <div className="font-medium truncate">{shift.type}</div>
                      <div className="text-gray-200 opacity-80">
                        {formatTime(shift.startHour)} - {formatTime(shift.startHour + shift.duration)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-gray-700">
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-600 rounded"></div>
            <span className="text-gray-400 text-sm">Floor Supervision</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-600 rounded"></div>
            <span className="text-gray-400 text-sm">Classes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-600 rounded"></div>
            <span className="text-gray-400 text-sm">Personal Training</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-orange-600 rounded"></div>
            <span className="text-gray-400 text-sm">Special Events</span>
          </div>
        </div>
      </div>
    </div>
  );
}
