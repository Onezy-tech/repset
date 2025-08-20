import React from 'react';
import { verifyUserGymAccess, getServerAuthSession, getUserByClerkId } from '@/lib/auth';

interface UserDashboardPageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function UserDashboardPage({ params }: UserDashboardPageProps) {
  const { gymId } = await params;

  // Since layout already handles security, we can just get the user info for display
  const session = await getServerAuthSession();
  if (!session) {
    // This shouldn't happen since layout handles auth, but just in case
    return <div>Loading...</div>;
  }

    // Get the current user's database ID
  const currentUser = await getUserByClerkId(session.user.id);
  if (!currentUser) {
    return <div>User not found</div>;
  }
  
  const accessCheck = await verifyUserGymAccess(session.user.id, gymId, currentUser.id);
  
  // If layout didn't catch this, something's wrong
  if (!accessCheck.isAuthorized) {
    return <div>Access denied</div>;
  }

  const { user, userRole } = accessCheck;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome to {userRole.gym.name}
        </h1>
        <p className="text-gray-600 mt-2">
          Role: {userRole.role} | User: {user.name || user.email}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          User ID: {user.id} | Gym ID: {gymId}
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