'use client';

import { useState } from 'react';

export default function MembersTable() {
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const members = [
    {
      id: '1',
      name: 'John Smith',
      email: 'john.smith@email.com',
      phone: '+1 (555) 123-4567',
      plan: 'Premium',
      status: 'Active',
      joinDate: '2024-01-15',
      lastVisit: '2024-01-20',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20a%20young%20man%20with%20dark%20hair%20wearing%20a%20casual%20shirt%2C%20clean%20background%2C%20high%20quality%20portrait&width=100&height=100&seq=member1&orientation=squarish'
    },
    {
      id: '2',
      name: 'Sarah Johnson',
      email: 'sarah.j@email.com',
      phone: '+1 (555) 234-5678',
      plan: 'Basic',
      status: 'Active',
      joinDate: '2024-01-10',
      lastVisit: '2024-01-19',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20a%20young%20woman%20with%20blonde%20hair%20wearing%20business%20casual%20attire%2C%20clean%20background%2C%20high%20quality%20portrait&width=100&height=100&seq=member2&orientation=squarish'
    },
    {
      id: '3',
      name: 'Mike Davis',
      email: 'mike.davis@email.com',
      phone: '+1 (555) 345-6789',
      plan: 'Premium',
      status: 'Expired',
      joinDate: '2023-12-01',
      lastVisit: '2024-01-05',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20a%20middle-aged%20man%20with%20brown%20hair%20wearing%20a%20polo%20shirt%2C%20clean%20background%2C%20high%20quality%20portrait&width=100&height=100&seq=member3&orientation=squarish'
    },
    {
      id: '4',
      name: 'Emily Wilson',
      email: 'emily.wilson@email.com',
      phone: '+1 (555) 456-7890',
      plan: 'Standard',
      status: 'Active',
      joinDate: '2024-01-08',
      lastVisit: '2024-01-20',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20a%20young%20woman%20with%20curly%20hair%20wearing%20a%20casual%20top%2C%20clean%20background%2C%20high%20quality%20portrait&width=100&height=100&seq=member4&orientation=squarish'
    },
    {
      id: '5',
      name: 'David Brown',
      email: 'david.brown@email.com',
      phone: '+1 (555) 567-8901',
      plan: 'Premium',
      status: 'Suspended',
      joinDate: '2023-11-20',
      lastVisit: '2024-01-15',
      avatar: 'https://readdy.ai/api/search-image?query=professional%20headshot%20of%20a%20young%20man%20with%20short%20hair%20wearing%20a%20button-up%20shirt%2C%20clean%20background%2C%20high%20quality%20portrait&width=100&height=100&seq=member5&orientation=squarish'
    }
  ];

  const handleSelectMember = (memberId: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSelectAll = () => {
    setSelectedMembers(
      selectedMembers.length === members.length 
        ? [] 
        : members.map(member => member.id)
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'text-green-400 bg-green-500/10';
      case 'Expired':
        return 'text-red-400 bg-red-500/10';
      case 'Suspended':
        return 'text-yellow-400 bg-yellow-500/10';
      default:
        return 'text-gray-400 bg-gray-500/10';
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'Premium':
        return 'text-purple-400 bg-purple-500/10';
      case 'Standard':
        return 'text-blue-400 bg-blue-500/10';
      case 'Basic':
        return 'text-gray-400 bg-gray-500/10';
      default:
        return 'text-gray-400 bg-gray-500/10';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-gray-800/50">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Members List</h2>
          {selectedMembers.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">
                {selectedMembers.length} selected
              </span>
              <button className="text-red-400 hover:text-red-300 text-sm font-medium">
                Bulk Actions
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-800/30">
            <tr>
              <th className="px-6 py-4 text-left">
                <input
                  type="checkbox"
                  checked={selectedMembers.length === members.length}
                  onChange={handleSelectAll}
                  className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500/20 focus:ring-2"
                />
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Member
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Contact
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Plan
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Last Visit
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50">
            {members.map((member) => (
              <tr key={member.id} className="hover:bg-gray-800/20 transition-colors duration-150">
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(member.id)}
                    onChange={() => handleSelectMember(member.id)}
                    className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500/20 focus:ring-2"
                  />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-white font-medium">{member.name}</p>
                      <p className="text-gray-400 text-sm">Joined {member.joinDate}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div>
                    <p className="text-white text-sm">{member.email}</p>
                    <p className="text-gray-400 text-sm">{member.phone}</p>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPlanColor(member.plan)}`}>
                    {member.plan}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(member.status)}`}>
                    {member.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-300 text-sm">
                  {member.lastVisit}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200">
                      <i className="ri-eye-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200">
                      <i className="ri-edit-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                    <button className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all duration-200">
                      <i className="ri-more-2-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 border-t border-gray-800/50 flex items-center justify-between">
        <p className="text-sm text-gray-400">
          Showing 1 to {members.length} of {members.length} members
        </p>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1 text-sm text-gray-400 border border-gray-700 rounded hover:bg-gray-800/50 transition-colors">
            Previous
          </button>
          <button className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors">
            1
          </button>
          <button className="px-3 py-1 text-sm text-gray-400 border border-gray-700 rounded hover:bg-gray-800/50 transition-colors">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
