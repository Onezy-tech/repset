import React from 'react';
import { getServerAuthSession, getUserByClerkId } from '@/lib/auth';
import { prisma } from '@/db';

interface DebugPageProps {
  params: Promise<{
    gymId: string;
    userId: string;
  }>;
}

export default async function DebugPage({ params }: DebugPageProps) {
  const { gymId, userId } = await params;

  // Get current authenticated session
  const session = await getServerAuthSession();
  
  if (!session) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-red-600">No Session</h1>
        <p>User is not authenticated</p>
      </div>
    );
  }

  // Get the current user from database
  const currentUser = await getUserByClerkId(session.user.id);
  
  // Get the user roles for debugging
  const userRoles = await prisma.userRole.findMany({
    where: {
      userId: currentUser?.id
    },
    include: {
      gym: {
        select: {
          id: true,
          name: true,
          status: true
        }
      }
    }
  });

  // Check if the target user exists
  const targetUser = await prisma.user.findUnique({
    where: {
      id: userId
    }
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Debug Information</h1>
      
      <div className="bg-white p-4 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">URL Parameters</h2>
        <p><strong>Gym ID:</strong> {gymId}</p>
        <p><strong>User ID:</strong> {userId}</p>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Session Information</h2>
        <p><strong>Clerk ID:</strong> {session.user.id}</p>
        <p><strong>Session ID:</strong> {session.sessionId}</p>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Current User (from database)</h2>
        {currentUser ? (
          <div>
            <p><strong>Database ID:</strong> {currentUser.id}</p>
            <p><strong>Clerk ID:</strong> {currentUser.clerkId}</p>
            <p><strong>Name:</strong> {currentUser.name || 'N/A'}</p>
            <p><strong>Email:</strong> {currentUser.email}</p>
          </div>
        ) : (
          <p className="text-red-600">User not found in database</p>
        )}
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Target User Check</h2>
        {targetUser ? (
          <div>
            <p><strong>Target User ID:</strong> {targetUser.id}</p>
            <p><strong>Target Clerk ID:</strong> {targetUser.clerkId}</p>
            <p><strong>Target Name:</strong> {targetUser.name || 'N/A'}</p>
            <p><strong>Target Email:</strong> {targetUser.email}</p>
            <p className="mt-2">
              <strong>Match Status:</strong> 
              <span className={currentUser?.id === targetUser.id ? 'text-green-600' : 'text-red-600'}>
                {currentUser?.id === targetUser.id ? ' ✅ MATCH' : ' ❌ MISMATCH'}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-red-600">Target user with ID {userId} not found in database</p>
        )}
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">User Roles</h2>
        {userRoles.length > 0 ? (
          <div className="space-y-2">
            {userRoles.map((role, index) => (
              <div key={index} className="border-l-4 border-blue-500 pl-4">
                <p><strong>Gym:</strong> {role.gym.name} ({role.gym.id})</p>
                <p><strong>Role:</strong> {role.role}</p>
                <p><strong>Status:</strong> {role.gym.status}</p>
                <p className="mt-1">
                  <strong>Gym Match:</strong> 
                  <span className={role.gym.id === gymId ? 'text-green-600' : 'text-red-600'}>
                    {role.gym.id === gymId ? ' ✅ MATCH' : ' ❌ NO MATCH'}
                  </span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-red-600">No roles found for user</p>
        )}
      </div>
    </div>
  );
}
