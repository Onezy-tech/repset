
'use client';

import { useState } from 'react';

export default function AttendanceTable() {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('checkIn');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const itemsPerPage = 10;

  const attendanceData = [
    {
      id: 1,
      name: 'Sarah Johnson',
      type: 'Member',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20young%20woman%20with%20short%20brown%20hair%20smiling%20warmly%20at%20camera%20wearing%20casual%20fitness%20attire%20in%20modern%20gym%20setting&width=40&height=40&seq=1&orientation=squarish',
      checkIn: '08:30 AM',
      checkOut: '10:15 AM',
      duration: '1h 45m',
      status: 'Completed',
      membershipPlan: 'Premium'
    },
    {
      id: 2,
      name: 'Mike Rodriguez',
      type: 'Staff',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20middle%20aged%20hispanic%20man%20with%20beard%20smiling%20confidently%20wearing%20gym%20staff%20uniform%20in%20fitness%20center%20environment&width=40&height=40&seq=2&orientation=squarish',
      checkIn: '07:00 AM',
      checkOut: '-',
      duration: '7h 32m',
      status: 'Present',
      role: 'Personal Trainer'
    },
    {
      id: 3,
      name: 'Emily Chen',
      type: 'Member',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20young%20asian%20woman%20with%20long%20black%20hair%20smiling%20brightly%20wearing%20workout%20clothes%20in%20modern%20fitness%20facility&width=40&height=40&seq=3&orientation=squarish',
      checkIn: '09:15 AM',
      checkOut: '-',
      duration: '5h 17m',
      status: 'Present',
      membershipPlan: 'Basic'
    },
    {
      id: 4,
      name: 'David Wilson',
      type: 'Member',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20middle%20aged%20caucasian%20man%20with%20glasses%20smiling%20warmly%20wearing%20athletic%20wear%20in%20contemporary%20gym%20setting&width=40&height=40&seq=4&orientation=squarish',
      checkIn: '06:45 AM',
      checkOut: '08:30 AM',
      duration: '1h 45m',
      status: 'Completed',
      membershipPlan: 'Premium'
    },
    {
      id: 5,
      name: 'Lisa Park',
      type: 'Staff',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20young%20korean%20woman%20with%20shoulder%20length%20hair%20smiling%20professionally%20wearing%20gym%20trainer%20outfit%20in%20fitness%20center&width=40&height=40&seq=5&orientation=squarish',
      checkIn: '08:00 AM',
      checkOut: '04:00 PM',
      duration: '8h 0m',
      status: 'Completed',
      role: 'Front Desk Manager'
    },
    {
      id: 6,
      name: 'Alex Thompson',
      type: 'Member',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20young%20caucasian%20man%20with%20short%20blonde%20hair%20smiling%20confidently%20wearing%20athletic%20wear%20in%20modern%20gym%20environment&width=40&height=40&seq=6&orientation=squarish',
      checkIn: '10:00 AM',
      checkOut: '-',
      duration: '4h 32m',
      status: 'Present',
      membershipPlan: 'Premium'
    },
    {
      id: 7,
      name: 'Maria Garcia',
      type: 'Member',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20middle%20aged%20latina%20woman%20with%20curly%20hair%20smiling%20warmly%20wearing%20fitness%20attire%20in%20contemporary%20gym%20setting&width=40&height=40&seq=7&orientation=squarish',
      checkIn: '07:30 AM',
      checkOut: '09:45 AM',
      duration: '2h 15m',
      status: 'Completed',
      membershipPlan: 'Basic'
    },
    {
      id: 8,
      name: 'James Wright',
      type: 'Staff',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20young%20african%20american%20man%20with%20short%20hair%20smiling%20professionally%20wearing%20gym%20staff%20polo%20shirt%20in%20fitness%20facility&width=40&height=40&seq=8&orientation=squarish',
      checkIn: '09:00 AM',
      checkOut: '-',
      duration: '5h 32m',
      status: 'Present',
      role: 'Group Fitness Instructor'
    }
  ];

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      'Present': 'bg-emerald-500/20 text-emerald-400',
      'Completed': 'bg-blue-500/20 text-blue-400',
      'Absent': 'bg-red-500/20 text-red-400'
    };
    return styles[status as keyof typeof styles] || 'bg-gray-500/20 text-gray-400';
  };

  const totalPages = Math.ceil(attendanceData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = attendanceData.slice(startIndex, endIndex);

  return (
    <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl overflow-hidden">
      {/* Table Header */}
      <div className="px-6 py-4 border-b border-gray-700/50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Individual Attendance</h3>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>Showing {startIndex + 1}-{Math.min(endIndex, attendanceData.length)} of {attendanceData.length}</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-900/50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                User
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                onClick={() => handleSort('checkIn')}
              >
                <div className="flex items-center gap-1">
                  Check In
                  <i className={`ri-arrow-${sortBy === 'checkIn' && sortOrder === 'asc' ? 'up' : 'down'}-s-line text-xs`}></i>
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Check Out
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                onClick={() => handleSort('duration')}
              >
                <div className="flex items-center gap-1">
                  Duration
                  <i className={`ri-arrow-${sortBy === 'duration' && sortOrder === 'asc' ? 'up' : 'down'}-s-line text-xs`}></i>
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Details
              </th>
              <th className="px-6 py-4 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700/50">
            {currentData.map((record) => (
              <tr key={record.id} className="hover:bg-gray-700/30 transition-colors duration-200">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <img 
                      src={record.avatar} 
                      alt={record.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-white">{record.name}</div>
                      <div className="text-sm text-gray-400">
                        {record.type} {record.type === 'Member' ? `• ${record.membershipPlan}` : `• ${record.role}`}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                  {record.checkIn}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                  {record.checkOut}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                  {record.duration}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusBadge(record.status)}`}>
                    {record.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {record.type === 'Member' ? record.membershipPlan : record.role}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                  <div className="flex items-center justify-end gap-2">
                    <button className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-700/50 transition-all duration-200">
                      <i className="ri-eye-line"></i>
                    </button>
                    <button className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-700/50 transition-all duration-200">
                      <i className="ri-more-2-line"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Showing {startIndex + 1} to {Math.min(endIndex, attendanceData.length)} of {attendanceData.length} results
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 text-sm text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              <i className="ri-arrow-left-s-line"></i>
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-3 py-2 text-sm rounded-lg transition-all duration-200 ${
                  currentPage === page
                    ? 'bg-red-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                {page}
              </button>
            ))}
            
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 text-sm text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              <i className="ri-arrow-right-s-line"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
