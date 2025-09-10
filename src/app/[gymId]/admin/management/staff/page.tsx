
'use client';

import InviteStaffModal from '@/components/admin/dashboard/modals/InviteStaffModal';
import BulkActionsBar from '@/components/admin/management/staff/BulkActionsBar';
import ImportStaffModal from '@/components/admin/management/staff/ImportStaffModal';
import StaffFilters from '@/components/admin/management/staff/StaffFilters';
import StaffProfileDrawer from '@/components/admin/management/staff/StaffProfileDrawer';
import StaffStats from '@/components/admin/management/staff/StaffStats';
import StaffTable from '@/components/admin/management/staff/StaffTable';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface Staff {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'TRAINER' | 'RECEPTION';
  status: 'active' | 'pending' | 'suspended' | 'inactive';
  locations: string[];
  shift: {
    today: string | null;
    schedule: any[];
  };
  lastSeen: string;
  payRate: number;
  commission: number;
  certifications: {
    name: string;
    expiryDate: string;
    status: 'valid' | 'expiring' | 'expired';
  }[];
  joinedAt: string;
  permissions: string[];
  twoFactorEnabled: boolean;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    role: 'all',
    status: 'all',
    location: 'all',
    shift: 'all',
    certification: 'all'
  });
  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedStaffProfile, setSelectedStaffProfile] = useState<Staff | null>(null);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Mock data - would come from API
  useEffect(() => {
    const mockStaff: Staff[] = [
      {
        id: '1',
        name: 'Sarah Johnson',
        email: 'sarah.johnson@repset.com',
        phone: '+1 (555) 123-4567',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20gym%20manager%20portrait%2C%20confident%20business%20woman%2C%20fitness%20industry%20leader%2C%20professional%20headshot&width=200&height=200&seq=staff-sarah&orientation=squarish',
        role: 'ADMIN',
        status: 'active',
        locations: ['Downtown', 'Northside'],
        shift: {
          today: '08:00 - 18:00',
          schedule: []
        },
        lastSeen: '2024-01-15T14:30:00Z',
        payRate: 65000,
        commission: 0,
        certifications: [
          { name: 'Certified Manager', expiryDate: '2024-12-31', status: 'valid' },
          { name: 'First Aid', expiryDate: '2024-03-15', status: 'expiring' }
        ],
        joinedAt: '2023-01-15T10:00:00Z',
        permissions: ['manage_members', 'manage_staff', 'view_reports', 'manage_settings'],
        twoFactorEnabled: true
      },
      {
        id: '2',
        name: 'Mike Rodriguez',
        email: 'mike.rodriguez@repset.com',
        phone: '+1 (555) 234-5678',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20male%20personal%20trainer%20portrait%2C%20athletic%20fitness%20coach%2C%20gym%20instructor%20professional%20photo%2C%20muscular%20trainer&width=200&height=200&seq=staff-mike&orientation=squarish',
        role: 'TRAINER',
        status: 'active',
        locations: ['Downtown'],
        shift: {
          today: '06:00 - 15:00',
          schedule: []
        },
        lastSeen: '2024-01-15T13:45:00Z',
        payRate: 45000,
        commission: 15,
        certifications: [
          { name: 'NASM-CPT', expiryDate: '2024-08-20', status: 'valid' },
          { name: 'Nutrition Specialist', expiryDate: '2024-01-30', status: 'expiring' }
        ],
        joinedAt: '2023-03-20T09:00:00Z',
        permissions: ['manage_workouts', 'view_members', 'schedule_sessions'],
        twoFactorEnabled: false
      },
      {
        id: '3',
        name: 'Emily Chen',
        email: 'emily.chen@repset.com',
        phone: '+1 (555) 345-6789',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20receptionist%20portrait%2C%20friendly%20customer%20service%20representative%2C%20gym%20front%20desk%20staff%2C%20welcoming%20smile&width=200&height=200&seq=staff-emily&orientation=squarish',
        role: 'RECEPTION',
        status: 'active',
        locations: ['Northside'],
        shift: {
          today: '14:00 - 22:00',
          schedule: []
        },
        lastSeen: '2024-01-15T16:20:00Z',
        payRate: 35000,
        commission: 0,
        certifications: [
          { name: 'Customer Service', expiryDate: '2025-06-15', status: 'valid' }
        ],
        joinedAt: '2023-06-10T08:00:00Z',
        permissions: ['check_in_members', 'handle_payments', 'basic_support'],
        twoFactorEnabled: true
      },
      {
        id: '4',
        name: 'David Kim',
        email: 'david.kim@repset.com',
        phone: '+1 (555) 456-7890',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20male%20fitness%20instructor%20portrait%2C%20group%20class%20teacher%2C%20yoga%20and%20pilates%20instructor%2C%20athletic%20pose&width=200&height=200&seq=staff-david&orientation=squarish',
        role: 'TRAINER',
        status: 'pending',
        locations: ['Elite Performance'],
        shift: {
          today: null,
          schedule: []
        },
        lastSeen: '2024-01-10T12:00:00Z',
        payRate: 42000,
        commission: 12,
        certifications: [
          { name: 'Yoga Alliance RYT-200', expiryDate: '2024-11-30', status: 'valid' },
          { name: 'Pilates Certified', expiryDate: '2023-12-31', status: 'expired' }
        ],
        joinedAt: '2024-01-05T10:00:00Z',
        permissions: ['manage_classes', 'view_members'],
        twoFactorEnabled: false
      },
      {
        id: '5',
        name: 'Alex Thompson',
        email: 'alex.thompson@repset.com',
        phone: '+1 (555) 567-8901',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20gym%20manager%20portrait%2C%20athletic%20director%2C%20fitness%20center%20manager%2C%20leadership%20pose%2C%20confident%20expression&width=200&height=200&seq=staff-alex&orientation=squarish',
        role: 'MANAGER',
        status: 'active',
        locations: ['Elite Performance'],
        shift: {
          today: '09:00 - 17:00',
          schedule: []
        },
        lastSeen: '2024-01-15T15:10:00Z',
        payRate: 55000,
        commission: 5,
        certifications: [
          { name: 'Management Certification', expiryDate: '2024-09-15', status: 'valid' },
          { name: 'Safety Training', expiryDate: '2024-02-28', status: 'expiring' }
        ],
        joinedAt: '2023-08-01T08:00:00Z',
        permissions: ['manage_location', 'manage_staff', 'view_reports', 'schedule_staff'],
        twoFactorEnabled: true
      },
      {
        id: '6',
        name: 'Jessica Wu',
        email: 'jessica.wu@repset.com',
        phone: '+1 (555) 678-9012',
        avatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20fitness%20trainer%20portrait%2C%20group%20fitness%20instructor%2C%20energetic%20trainer%2C%20motivational%20pose&width=200&height=200&seq=staff-jessica&orientation=squarish',
        role: 'TRAINER',
        status: 'suspended',
        locations: ['Downtown', 'Northside'],
        shift: {
          today: null,
          schedule: []
        },
        lastSeen: '2024-01-12T18:30:00Z',
        payRate: 43000,
        commission: 10,
        certifications: [
          { name: 'Group Fitness', expiryDate: '2024-07-20', status: 'valid' },
          { name: 'CPR Certified', expiryDate: '2024-01-20', status: 'expiring' }
        ],
        joinedAt: '2023-04-15T09:00:00Z',
        permissions: ['manage_classes', 'view_members'],
        twoFactorEnabled: false
      }
    ];

    setStaff(mockStaff);
    setLoading(false);
  }, []);

  const filteredAndSortedStaff = staff
    .filter(member => {
      const matchesSearch =
        member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.role.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = filters.role === 'all' || member.role === filters.role.toUpperCase();
      const matchesStatus = filters.status === 'all' || member.status === filters.status;
      const matchesLocation = filters.location === 'all' || member.locations.includes(filters.location);
      const matchesShift = filters.shift === 'all' ||
        (filters.shift === 'scheduled' && member.shift.today) ||
        (filters.shift === 'off' && !member.shift.today);

      const matchesCertification = filters.certification === 'all' ||
        (filters.certification === 'expiring' && member.certifications.some(cert => cert.status === 'expiring')) ||
        (filters.certification === 'expired' && member.certifications.some(cert => cert.status === 'expired'));

      return matchesSearch && matchesRole && matchesStatus && matchesLocation && matchesShift && matchesCertification;
    })
    .sort((a, b) => {
      let aValue = a[sortBy as keyof Staff] as any;
      let bValue = b[sortBy as keyof Staff] as any;

      if (sortBy === 'lastSeen') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const handleBulkAction = (action: string) => {
    console.log(`Performing ${action} on`, selectedStaff);
    // Handle bulk actions here
    setSelectedStaff([]);
  };

  const handleStaffUpdate = (updatedStaff: Staff) => {
    setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
  };

  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Team</h1>
            <p className="text-gray-400">Manage staff across all your gym locations</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-upload-line mr-2"></i>
              Import CSV
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-user-add-line mr-2"></i>
              Invite Staff
            </motion.button>
          </div>
        </motion.div>

        {/* Stats */}
        <StaffStats staff={staff} />

        {/* Filters */}
        <StaffFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          filters={filters}
          onFiltersChange={setFilters}
          staff={staff}
        />

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selectedStaff.length > 0 && (
            <BulkActionsBar
              selectedCount={selectedStaff.length}
              onBulkAction={handleBulkAction}
              onClear={() => setSelectedStaff([])}
            />
          )}
        </AnimatePresence>

        {/* Staff Table */}
        <StaffTable
          staff={filteredAndSortedStaff}
          loading={loading}
          selectedStaff={selectedStaff}
          onSelectionChange={setSelectedStaff}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(field) => {
            if (sortBy === field) {
              setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
            } else {
              setSortBy(field);
              setSortOrder('asc');
            }
          }}
          onStaffClick={setSelectedStaffProfile}
          onStaffUpdate={handleStaffUpdate}
        />

        {/* Modals & Drawers */}
        <InviteStaffModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
        />

        <ImportStaffModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
        />

        <StaffProfileDrawer
          staff={selectedStaffProfile}
          isOpen={!!selectedStaffProfile}
          onClose={() => setSelectedStaffProfile(null)}
          onUpdate={handleStaffUpdate}
        />
      </div>
    </div>
  );
}
