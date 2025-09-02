import { ClassesData } from '@/types/member/classes';

export const mockClassesData: ClassesData = {
  stats: {
    availableToday: 8,
    registered: 3,
    thisWeek: 12,
    totalAttended: 45
  },
  classes: [
    {
      id: '1',
      title: 'Morning Yoga Flow',
      instructor: {
        name: 'Sarah Johnson',
        avatar: 'https://ui-avatars.com/api/?name=Sarah+Johnson&background=374151&color=ffffff&size=48'
      },
      time: '7:00 AM',
      date: '2025-09-02',
      capacity: {
        current: 12,
        max: 15
      },
      status: 'ACTIVE',
      registered: true,
      difficulty: 'Low',
      category: 'Flexibility'
    },
    {
      id: '2',
      title: 'HIIT Cardio Blast',
      instructor: {
        name: 'Mike Rodriguez',
        avatar: 'https://ui-avatars.com/api/?name=Mike+Rodriguez&background=374151&color=ffffff&size=48'
      },
      time: '6:00 PM',
      date: '2025-09-02',
      capacity: {
        current: 18,
        max: 20
      },
      status: 'ACTIVE',
      registered: false,
      difficulty: 'High',
      category: 'Cardio'
    },
    {
      id: '3',
      title: 'Strength Training 101',
      instructor: {
        name: 'Alex Chen',
        avatar: 'https://ui-avatars.com/api/?name=Alex+Chen&background=374151&color=ffffff&size=48'
      },
      time: '5:30 PM',
      date: '2025-09-02',
      capacity: {
        current: 10,
        max: 10
      },
      status: 'FULL',
      registered: false,
      difficulty: 'Medium',
      category: 'Strength'
    },
    {
      id: '4',
      title: 'Pilates Core Focus',
      instructor: {
        name: 'Emma Wilson',
        avatar: 'https://ui-avatars.com/api/?name=Emma+Wilson&background=374151&color=ffffff&size=48'
      },
      time: '8:00 AM',
      date: '2025-09-02',
      capacity: {
        current: 8,
        max: 12
      },
      status: 'ACTIVE',
      registered: false,
      difficulty: 'Medium',
      category: 'Flexibility'
    }
  ]
};