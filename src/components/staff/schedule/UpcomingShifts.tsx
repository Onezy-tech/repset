
'use client';

export default function UpcomingShifts() {
  const upcomingShifts = [
    {
      id: 1,
      title: 'Morning Floor Supervision',
      date: 'Today',
      time: '6:00 AM - 2:00 PM',
      type: 'Floor Supervision',
      status: 'upcoming',
      location: 'Main Floor',
      color: 'bg-blue-600'
    },
    {
      id: 2,
      title: 'Yoga Class - Beginners',
      date: 'Tomorrow',
      time: '9:00 AM - 10:00 AM',
      type: 'Class Instruction',
      status: 'scheduled',
      location: 'Studio A',
      color: 'bg-green-600'
    },
    {
      id: 3,
      title: 'Personal Training Sessions',
      date: 'Dec 18',
      time: '3:00 PM - 7:00 PM',
      type: 'Personal Training',
      status: 'scheduled',
      location: 'PT Area',
      color: 'bg-purple-600'
    },
    {
      id: 4,
      title: 'Evening Shift Coverage',
      date: 'Dec 19',
      time: '4:00 PM - 12:00 AM',
      type: 'Floor Supervision',
      status: 'scheduled',
      location: 'Main Floor',
      color: 'bg-blue-600'
    },
    {
      id: 5,
      title: 'Weekend HIIT Class',
      date: 'Dec 21',
      time: '10:00 AM - 11:00 AM',
      type: 'Class Instruction',
      status: 'scheduled',
      location: 'Studio B',
      color: 'bg-green-600'
    }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':
        return 'bg-orange-500/20 text-orange-400 border border-orange-500/30';
      case 'scheduled':
        return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border border-gray-500/30';
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Upcoming Shifts</h2>
        <button className="text-blue-400 hover:text-blue-300 text-sm font-medium">
          View All
        </button>
      </div>

      <div className="space-y-4">
        {upcomingShifts.map((shift) => (
          <div key={shift.id} className="flex items-center gap-4 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors">
            <div className={`w-3 h-3 ${shift.color} rounded-full flex-shrink-0`}></div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-medium text-white truncate">{shift.title}</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(shift.status)}`}>
                  {shift.status}
                </span>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span className="flex items-center gap-1">
                  <i className="ri-calendar-line w-4 h-4 flex items-center justify-center"></i>
                  {shift.date}
                </span>
                <span className="flex items-center gap-1">
                  <i className="ri-time-line w-4 h-4 flex items-center justify-center"></i>
                  {shift.time}
                </span>
                <span className="flex items-center gap-1">
                  <i className="ri-map-pin-line w-4 h-4 flex items-center justify-center"></i>
                  {shift.location}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-600 rounded-lg transition-colors">
                <i className="ri-edit-line w-4 h-4 flex items-center justify-center"></i>
              </button>
              <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-600 rounded-lg transition-colors">
                <i className="ri-more-2-line w-4 h-4 flex items-center justify-center"></i>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-gray-700">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">Next 7 days: 5 shifts scheduled</span>
          <button className="text-blue-400 hover:text-blue-300 font-medium">
            Request Schedule Change
          </button>
        </div>
      </div>
    </div>
  );
}
