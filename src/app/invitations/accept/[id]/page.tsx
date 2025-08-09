'use client';

import React, { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2, CheckCircle, XCircle, Building2, UserPlus } from 'lucide-react';
import { useAuth } from '@clerk/nextjs';

const InvitationAcceptPage = () => {
  const { id: inviteId } = useParams() as { id: string };
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();

  // Get invitation details
  const { data: invitationData, isLoading: isLoadingDetails, error: detailsError } = api.email.invitations.getDetails.useQuery(
    { inviteId },
    { enabled: !!inviteId }
  );

  // Accept invitation mutation
  const acceptMutation = api.email.invitations.accept.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message);
        // Redirect to appropriate dashboard
        if (result.data?.redirectUrl) {
          router.push(result.data.redirectUrl);
        } else {
          router.push('/dashboard');
        }
      } else {
        toast.error(result.message || 'Failed to accept invitation');
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to accept invitation. Please try again.');
    },
  });

  const handleAcceptInvitation = () => {
    if (!isSignedIn) {
      toast.error('Please sign in to accept this invitation');
      router.push('/sign-in');
      return;
    }

    acceptMutation.mutate({ inviteId });
  };

  // Redirect to sign in if not authenticated
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push(`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [isLoaded, isSignedIn, router]);

  // Loading state
  if (!isLoaded || isLoadingDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading invitation...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (detailsError || !invitationData?.success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Invitation Not Found</h2>
            <p className="text-gray-600 mb-4">
              {invitationData?.message || 'This invitation may have expired or is no longer valid.'}
            </p>
            <Button onClick={() => router.push('/')} variant="outline">
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const invitation = invitationData.data;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-blue-100 rounded-full">
            <UserPlus className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl">You're Invited!</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Invitation Details */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Building2 className="h-5 w-5 text-gray-500" />
              <div>
                <p className="font-medium text-gray-900">{invitation.gym.name}</p>
                <p className="text-sm text-gray-600">{invitation.gym.address}</p>
              </div>
            </div>
            
            <div className="border-t pt-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Role</p>
                  <p className="font-medium capitalize">{invitation.role.toLowerCase()}</p>
                </div>
                <div>
                  <p className="text-gray-500">Invited by</p>
                  <p className="font-medium">{invitation.inviterName}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Invitation Message */}
          <div className="text-center">
            <p className="text-gray-700">
              You have been invited to join <strong>{invitation.gym.name}</strong> as a{' '}
              <strong>{invitation.role.toLowerCase()}</strong>.
            </p>
            {invitation.gym.description && (
              <p className="text-sm text-gray-600 mt-2">{invitation.gym.description}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleAcceptInvitation}
              disabled={acceptMutation.isPending}
              className="flex-1"
            >
              {acceptMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Accepting...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Accept Invitation
                </>
              )}
            </Button>
            
            <Button
              onClick={() => router.push('/')}
              variant="outline"
              className="flex-1"
              disabled={acceptMutation.isPending}
            >
              Decline
            </Button>
          </div>

          {/* Additional Info */}
          <div className="text-center text-xs text-gray-500">
            <p>By accepting this invitation, you agree to join {invitation.gym.name}</p>
            <p className="mt-1">
              Invited on {new Date(invitation.createdAt).toLocaleDateString()}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InvitationAcceptPage;
