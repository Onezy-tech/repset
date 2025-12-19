'use client';

import { useState } from 'react';

export default function ClassesCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + (direction === 'next' ? 1 : -1)));
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const hasClasses = (date: Date) => {
    // Mock data - in real app, this would check actual class schedule
    const day = date.getDate();
    return day % 3 === 0 || day % 7 === 0; // Some days have classes
  };

  const getClassCount = (date: Date) => {
    // Mock data - in real app, this would return actual class count
    const day = date.getDate();
    if (day % 7 === 0) return 3;
    if (day % 3 === 0) return 2;
    return 0;
  };

  const days = getDaysInMonth(currentDate);

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Classes Calendar</h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateMonth('prev')}
              className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              <i className="ri-arrow-left-line w-4 h-4 flex items-center justify-center"></i>
            </button>
            <h3 className="text-lg font-medium text-white min-w-[200px] text-center">
              {months[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h3>
            <button
              onClick={() => navigateMonth('next')}
              className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center"></i>
            </button>
          </div>
          <button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
            Add Class
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {daysOfWeek.map((day) => (
          <div key={day} className="p-3 text-center text-sm font-medium text-gray-400">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((date, index) => (
          <div key={index} className="aspect-square">
            {date ? (
              <button
                onClick={() => setSelectedDate(date)}
                className={`w-full h-full p-2 rounded-lg text-sm font-medium transition-all relative ${
                  isSelected(date)
                    ? 'bg-red-600 text-white'
                    : isToday(date)
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : hasClasses(date)
                    ? 'bg-gray-700/50 text-white hover:bg-gray-600/50'
                    : 'text-gray-400 hover:bg-gray-700/30 hover:text-white'
                }`}
              >
                <span className="block">{date.getDate()}</span>
                {hasClasses(date) && (
                  <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      isSelected(date) ? 'bg-white' : 'bg-red-500'
                    }`}></div>
                    {getClassCount(date) > 1 && (
                      <span className="text-xs font-bold">{getClassCount(date)}</span>
                    )}
                  </div>
                )}
              </button>
            ) : (
              <div className="w-full h-full"></div>
            )}
          </div>
        ))}
      </div>

      {/* Selected Date Classes */}
      <div className="mt-6 pt-6 border-t border-gray-700/50">
        <h3 className="text-lg font-medium text-white mb-4">
          Classes on {selectedDate.toLocaleDateString('en-US', { 
            weekday: 'long', 
            month: 'long', 
            day: 'numeric' 
          })}
        </h3>
        
        {hasClasses(selectedDate) ? (
          <div className="space-y-3">
            {Array.from({ length: getClassCount(selectedDate) }, (_, i) => (
              <div key={i} className="bg-gray-800/30 border border-gray-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-white">
                      {i === 0 ? 'Morning Yoga' : i === 1 ? 'HIIT Training' : 'Evening Pilates'}
                    </h4>
                    <p className="text-sm text-gray-400">
                      {i === 0 ? '07:00 AM - 08:00 AM' : i === 1 ? '09:00 AM - 09:45 AM' : '06:00 PM - 06:50 PM'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-400">
                      {i === 0 ? '18/20' : i === 1 ? '15/15' : '10/12'} members
                    </span>
                    <button className="text-red-400 hover:text-red-300 transition-colors">
                      <i className="ri-edit-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <i className="ri-calendar-line w-12 h-12 flex items-center justify-center text-gray-600 mx-auto mb-3"></i>
            <p className="text-gray-400 mb-4">No classes scheduled for this date</p>
            <button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
              Schedule Class
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
