
'use client';

import { api } from '@/trpc';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

interface AttendanceTableProps {
  dateRange?: { start: Date; end: Date };
  userTypeFilter?: 'all' | 'member' | 'staff';
}

export default function AttendanceTable({ dateRange, userTypeFilter = 'all' }: AttendanceTableProps) {
  const params = useParams();
  const gymId = params.gymId as string;

  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('checkIn');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const itemsPerPage = 10;

  // Use today as default date range
  const effectiveDateRange = useMemo(() => {
    if (dateRange) return dateRange;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [dateRange]);

  // Fetch attendance data
  const { data: reportData, isLoading } = api.admin.qrAttendance.getAttendanceReport.useQuery({
    gymId,
    dateRange: effectiveDateRange,
    filters: {
      userType: userTypeFilter,
    },
  });

  // Transform data for table display
  const attendanceData = useMemo(() => {
    if (!reportData?.detailedRecords) return [];

    const records: any[] = [];

    // Add member records
    if (reportData.detailedRecords.members) {
      reportData.detailedRecords.members.forEach((record: any) => {
        const checkInTime = new Date(record.checkInAt);
        const checkOutTime = record.checkOutAt ? new Date(record.checkOutAt) : null;
        const duration = checkOutTime
          ? Math.floor((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60))
          : Math.floor((new Date().getTime() - checkInTime.getTime()) / (1000 * 60));

        const hours = Math.floor(duration / 60);
        const minutes = duration % 60;

        records.push({
          id: record.id,
          name: record.user?.name || 'Unknown',
          email: record.user?.email || '',
          type: 'Member',
          checkIn: checkInTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          checkOut: checkOutTime ? checkOutTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-',
          duration: `${hours}h ${minutes}m`,
          status: checkOutTime ? 'Completed' : 'Present',
          details: record.qrCode?.name || 'QR Check-in',
          checkInTimestamp: checkInTime.getTime(),
        });
      });
    }

    // Add staff records
    if (reportData.detailedRecords.staff) {
      reportData.detailedRecords.staff.forEach((record: any) => {
        const checkInTime = record.checkInTime ? new Date(record.checkInTime) : null;
        const checkOutTime = record.checkOutTime ? new Date(record.checkOutTime) : null;

        records.push({
          id: record.id,
          name: record.staff?.user?.name || 'Unknown',
          email: record.staff?.user?.email || '',
          type: 'Staff',
          checkIn: checkInTime ? checkInTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-',
          checkOut: checkOutTime ? checkOutTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-',
          duration: `${record.totalHours.toFixed(1)}h`,
          status: checkOutTime ? 'Completed' : 'Present',
          details: `${record.regularHours.toFixed(1)}h regular${record.overtimeHours > 0 ? `, ${record.overtimeHours.toFixed(1)}h OT` : ''}`,
          checkInTimestamp: checkInTime ? checkInTime.getTime() : 0,
        });
      });
    }

    return records;
  }, [reportData]);

  // Sort data
  const sortedData = useMemo(() => {
    const sorted = [...attendanceData];
    sorted.sort((a, b) => {
      let aVal = a[sortBy as keyof typeof a];
      let bVal = b[sortBy as keyof typeof b];

      if (sortBy === 'checkIn') {
        aVal = a.checkInTimestamp;
        bVal = b.checkInTimestamp;
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [attendanceData, sortBy, sortOrder]);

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

  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = sortedData.slice(startIndex, endIndex);

  if (isLoading) {
    return (
      <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl overflow-hidden">
      {/* Table Header */}
      <div className="px-6 py-4 border-b border-gray-700/50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Individual Attendance</h3>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>Showing {sortedData.length > 0 ? startIndex + 1 : 0}-{Math.min(endIndex, sortedData.length)} of {sortedData.length}</span>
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
            {currentData.length > 0 ? (
              currentData.map((record) => (
                <tr key={record.id} className="hover:bg-gray-700/30 transition-colors duration-200">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${record.type === 'Member' ? 'bg-blue-500/20' : 'bg-purple-500/20'
                        }`}>
                        <i className={`${record.type === 'Member' ? 'ri-user-line text-blue-400' : 'ri-shield-user-line text-purple-400'} text-lg`}></i>
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-white">{record.name}</div>
                        <div className="text-sm text-gray-400">
                          {record.type} • {record.email}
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
                    {record.details}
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
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-400">
                    <i className="ri-calendar-close-line text-4xl mb-2"></i>
                    <p className="text-sm">No attendance records found</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Showing {sortedData.length > 0 ? startIndex + 1 : 0} to {Math.min(endIndex, sortedData.length)} of {sortedData.length} results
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
                className={`px-3 py-2 text-sm rounded-lg transition-all duration-200 ${currentPage === page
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
