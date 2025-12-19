"use client";

/**
 * Trial Billing Dashboard Component
 * 
 * Displays comprehensive billing information immediately after early payment,
 * solving the admin UX issue where billing information was only visible
 * after trial period ends.
 */

import React from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  Clock, 
  CreditCard, 
  Calendar, 
  AlertCircle,
  Receipt,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

interface TrialBillingDashboardProps {
  className?: string;
}

export function TrialBillingDashboard({ className }: TrialBillingDashboardProps) {
  const { 
    data: dashboardData, 
    isLoading, 
    error,
    refetch 
  } = api.platform.trialBilling.getAdminBillingDashboard.useQuery();

  const { 
    data: billingSummary 
  } = api.platform.trialBilling.getBillingSummary.useQuery();

  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="h-6 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className={className}>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load billing information. Please try again.
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => refetch()}
            className="ml-2"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!dashboardData?.data?.subscription) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>No Subscription</CardTitle>
          <CardDescription>
            You don't have an active subscription yet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button>Create Subscription</Button>
        </CardContent>
      </Card>
    );
  }

  const { subscription, summary, recentActivity } = dashboardData.data;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Admin Message Alert */}
      {subscription.adminExperience.message && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            {subscription.adminExperience.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Action Required Alert */}
      {subscription.adminExperience.actionRequired && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {subscription.adminExperience.actionRequired}
          </AlertDescription>
        </Alert>
      )}

      {/* Status Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Current Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Subscription Status
            </CardTitle>
            <Badge 
              variant={subscription.subscription.status === 'ACTIVE' ? 'default' : 'secondary'}
            >
              {subscription.subscription.status}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-2xl font-bold">
                {subscription.subscription.plan.name}
              </div>
              {subscription.subscription.trialStatus && (
                <Badge variant="outline">
                  Trial: {subscription.subscription.trialStatus}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Early Payment Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Early Payment
            </CardTitle>
            {subscription.earlyPayment.made ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent>
            {subscription.earlyPayment.made && subscription.earlyPayment.payment ? (
              <div className="space-y-1">
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(subscription.earlyPayment.payment.finalAmount)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Paid on {new Date(subscription.earlyPayment.payment.createdAt).toLocaleDateString()}
                </p>
                <Badge variant="success" className="text-xs">
                  Payment Confirmed
                </Badge>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-2xl font-bold text-muted-foreground">
                  Not Made
                </div>
                <p className="text-xs text-muted-foreground">
                  Secure your subscription with early payment
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Next Billing */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Next Billing
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {subscription.billing.nextBilling ? (
              <div className="space-y-1">
                <div className="text-2xl font-bold">
                  {formatCurrency(subscription.billing.nextBilling.amount)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Due {new Date(subscription.billing.nextBilling.date).toLocaleDateString()}
                </p>
                <Badge variant={subscription.billing.nextBilling.automatic ? 'default' : 'secondary'}>
                  {subscription.billing.nextBilling.automatic ? 'Automatic' : 'Manual'}
                </Badge>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                No upcoming billing
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Current Billing Cycle */}
      {subscription.billing.currentBillingCycle && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Current Billing Cycle
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Period:</span>
              <span className="text-sm">
                {new Date(subscription.billing.currentBillingCycle.startDate).toLocaleDateString()} - {new Date(subscription.billing.currentBillingCycle.endDate).toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Amount:</span>
              <span className="text-sm font-bold">
                {formatCurrency(subscription.billing.currentBillingCycle.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status:</span>
              <Badge 
                variant={
                  subscription.billing.currentBillingCycle.status === 'PAID' ? 'default' : 
                  subscription.billing.currentBillingCycle.status === 'TRIAL' ? 'secondary' : 
                  'destructive'
                }
              >
                {subscription.billing.currentBillingCycle.status}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trial Information */}
      {subscription.subscription.trialEndDate && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Trial Period
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Trial Ends:</span>
              <span className="text-sm font-bold">
                {new Date(subscription.subscription.trialEndDate).toLocaleDateString()}
              </span>
            </div>
            {subscription.subscription.plan.trialDuration && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Trial Duration:</span>
                <span className="text-sm">
                  {subscription.subscription.plan.trialDuration} days
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Days Remaining:</span>
              <span className="text-sm font-bold">
                {Math.max(0, Math.ceil((new Date(subscription.subscription.trialEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Invoices */}
      {subscription.billing.invoices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Recent Invoices
            </CardTitle>
            <CardDescription>
              Your billing history and invoices
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {subscription.billing.invoices.slice(0, 5).map((invoice: any) => (
                <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">{invoice.number}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(invoice.createdAt).toLocaleDateString()}
                      {invoice.paidAt && (
                        <span className="ml-2">• Paid {new Date(invoice.paidAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">
                      {formatCurrency(invoice.amount)}
                    </span>
                    <Badge 
                      variant={
                        invoice.status === 'PAID' ? 'default' :
                        invoice.status === 'SENT' ? 'secondary' :
                        'destructive'
                      }
                    >
                      {invoice.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest subscription and billing events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.slice(0, 8).map((activity: any, index: number) => (
                <div key={index} className="flex items-start gap-3 p-2 border-l-2 border-muted pl-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{activity.title}</span>
                      <Badge variant="outline" className="text-xs">
                        {activity.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {activity.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{new Date(activity.date).toLocaleDateString()}</span>
                      {activity.amount && (
                        <span className="font-medium">
                          {formatCurrency(activity.amount)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {activity.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Actions */}
      {summary.nextAction && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="font-medium">Next Action</div>
                <div className="text-sm text-muted-foreground">
                  {summary.nextAction}
                  {summary.nextActionDate && (
                    <span className="ml-2">
                      • {new Date(summary.nextActionDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <Button>
                View Details
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/**
 * Lightweight Trial Payment Status Component
 * For use in headers or summary sections
 */
export function TrialPaymentStatus({ className }: { className?: string }) {
  const { data: summary } = api.platform.trialBilling.getBillingSummary.useQuery();

  if (!summary?.data?.hasSubscription) {
    return null;
  }

  const { data } = summary;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {'hasEarlyPayment' in data && data.hasEarlyPayment ? (
        <>
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span className="text-sm font-medium">Payment Secured</span>
        </>
      ) : 'trialActive' in data && data.trialActive ? (
        <>
          <Clock className="h-4 w-4 text-orange-500" />
          <span className="text-sm font-medium">Trial Active</span>
        </>
      ) : (
        <>
          <CreditCard className="h-4 w-4 text-blue-500" />
          <span className="text-sm font-medium">Billing Active</span>
        </>
      )}
      <Badge variant="outline" className="text-xs">
        {'planName' in data ? data.planName : 'Subscription'}
      </Badge>
    </div>
  );
}
