'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, CreditCard } from 'lucide-react';

type GymSubscription = {
  id: string;
  startDate: string;
  currentPeriodEnd: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'CANCELLED';
};

type Props = {
  subscription?: GymSubscription;
  isLoggedIn: boolean;
  onJoin?: () => void;
  onRenew?: () => void;
};

export const MembershipStatus: React.FC<Props> = ({ subscription, isLoggedIn, onJoin, onRenew }) => {
  if (!isLoggedIn) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Join This Gym</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">Sign up to access all gym facilities and classes.</p>
          <Button onClick={onJoin} size="lg" className="w-full">
            <CreditCard className="w-5 h-5 mr-2" />
            Join Now
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Membership Status</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">You are not currently a member of this gym.</p>
          <Button onClick={onJoin} size="lg" className="w-full">
            <CreditCard className="w-5 h-5 mr-2" />
            Join This Gym
          </Button>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'EXPIRED': return 'bg-red-100 text-red-800';
      case 'CANCELLED': return 'bg-gray-100 text-gray-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Membership</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Status</span>
            <Badge className={getStatusColor(subscription.status)}>
              {subscription.status}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Started</span>
            <span className="text-sm text-gray-600">
              {new Date(subscription.startDate).toLocaleDateString()}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Current Period Ends</span>
            <span className="text-sm text-gray-600">
              {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
            </span>
          </div>
          
          {subscription.status === 'EXPIRED' && (
            <Button onClick={onRenew} size="lg" className="w-full">
              <CalendarDays className="w-5 h-5 mr-2" />
              Renew Membership
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
