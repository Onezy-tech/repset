import React from 'react';
import { getServerAuthSession, getUserByClerkId } from '@/lib/auth';

interface UserDashboardPageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function UserDashboardPage({ params }: UserDashboardPageProps) {
  const { gymId } = await params;

  // Layout already handles security, just get user info for display
  const session = await getServerAuthSession();
  if (!session) {
    return <div>Loading...</div>;
  }

  const currentUser = await getUserByClerkId(session.user.id);
  if (!currentUser) {
    return <div>User not found</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome to the dashboard
        </h1>
        <p className="text-gray-600 mt-2">
          User: {currentUser.name || currentUser.email}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          User ID: {currentUser.id} | Gym ID: {gymId}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Dashboard content */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Quick Stats</h2>
          <p className="text-gray-600">Your gym activity overview</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Recent Classes</h2>
          <p className="text-gray-600">Your upcoming and recent classes</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Membership Status</h2>
          <p className="text-gray-600">Your current membership details</p>
        </div>
      </div>
    </div>
  );
}