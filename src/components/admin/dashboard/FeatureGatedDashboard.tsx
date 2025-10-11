'use client';

import { FeatureGate, useCommonPermissions, useMyPermissions } from '@/hooks/usePermissions';
import { motion } from 'framer-motion';
import FeatureLimitNotification from './FeatureLimitNotification';
import SubscriptionStatusBanner from './SubscriptionStatusBanner';

export default function FeatureGatedDashboard() {
  const {
    canCreateGym,
    canManageMembers,
    canCreatePlans,
    hasAdvancedAnalytics,
    canManageMultipleGyms,
    hasActiveSubscription,
    isLoading
  } = useCommonPermissions();

  const { planName, planTier, platformPlanFeatures } = useMyPermissions();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-800 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-800 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="p-6 space-y-6">
        {/* Subscription Status Banner */}
        <SubscriptionStatusBanner />

        {/* Header with Plan Info */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Gym Management Dashboard
            </h1>
            <div className="flex items-center gap-3">
              <span className="text-gray-400">
                Current Plan:
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${planTier === 1 ? 'bg-green-500/10 text-green-400' :
                planTier === 2 ? 'bg-blue-500/10 text-blue-400' :
                  planTier === 3 ? 'bg-purple-500/10 text-purple-400' :
                    'bg-gray-500/10 text-gray-400'
                }`}>
                {planName || 'No Plan'} {planTier && `(Tier ${planTier})`}
              </span>
              <span className="text-gray-500 text-sm">
                {platformPlanFeatures.length} features available
              </span>
            </div>
          </div>
        </motion.div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Core Features - Always Available */}
          <FeatureGate
            featureCode="CORE_GYM_MANAGEMENT"
            fallback={<DisabledFeatureCard title="Gym Management" reason="Requires active subscription" />}
          >
            <FeatureCard
              title="Gym Management"
              description="Create and manage gym profiles, settings, and basic information"
              icon="ri-building-line"
              color="green"
              enabled={canCreateGym ?? false}
              href="/admin/gyms"
            />
          </FeatureGate>

          <FeatureGate
            featureCode="CORE_MEMBER_MANAGEMENT"
            fallback={<DisabledFeatureCard title="Member Management" reason="Requires active subscription" />}
          >
            <FeatureCard
              title="Member Management"
              description="Add, edit, and manage gym members and their profiles"
              icon="ri-user-heart-line"
              color="blue"
              enabled={canManageMembers ?? false}
              href="/admin/members"
            />
          </FeatureGate>

          <FeatureGate
            featureCode="CORE_PLAN_MANAGEMENT"
            fallback={<DisabledFeatureCard title="Membership Plans" reason="Requires active subscription" />}
          >
            <FeatureCard
              title="Membership Plans"
              description="Create and manage membership plans and pricing"
              icon="ri-vip-crown-line"
              color="yellow"
              enabled={canCreatePlans ?? false}
              href="/admin/plans"
            />
          </FeatureGate>

          <FeatureGate
            featureCode="CORE_PAYMENT_TRACKING"
            fallback={<DisabledFeatureCard title="Payment Tracking" reason="Requires active subscription" />}
          >
            <FeatureCard
              title="Payment Tracking"
              description="Record and track member payments and transactions"
              icon="ri-money-dollar-circle-line"
              color="emerald"
              enabled={hasActiveSubscription}
              href="/admin/payments"
            />
          </FeatureGate>

          {/* Analytics Features - Tiered */}
          <FeatureGate
            featureCode="ANALYTICS_BASIC"
            fallback={<DisabledFeatureCard title="Basic Analytics" reason="Not included in your plan" />}
          >
            <FeatureCard
              title="Basic Analytics"
              description="View basic reports on revenue and member statistics"
              icon="ri-bar-chart-line"
              color="indigo"
              enabled={true}
              href="/admin/analytics"
            />
          </FeatureGate>

          <FeatureGate
            featureCode="ANALYTICS_ADVANCED"
            fallback={<DisabledFeatureCard title="Advanced Analytics" reason="Upgrade to Pro plan" />}
          >
            <FeatureCard
              title="Advanced Analytics"
              description="Detailed analytics with trends, forecasting, and insights"
              icon="ri-line-chart-line"
              color="purple"
              enabled={hasAdvancedAnalytics ?? false}
              href="/admin/analytics/advanced"
              premium={!hasAdvancedAnalytics}
            />
          </FeatureGate>

          {/* Staff Management */}
          <FeatureGate
            featureCode="STAFF_BASIC"
            fallback={<DisabledFeatureCard title="Staff Management" reason="Upgrade to Pro plan" />}
          >
            <FeatureCard
              title="Staff Management"
              description="Manage staff members, roles, and permissions"
              icon="ri-team-line"
              color="teal"
              enabled={true}
              href="/admin/staff"
            />
          </FeatureGate>

          {/* Multi-Gym Management */}
          <FeatureGate
            featureCode="MULTI_GYM_MANAGEMENT"
            fallback={<DisabledFeatureCard title="Multiple Gyms" reason="Upgrade to Enterprise plan" />}
          >
            <FeatureCard
              title="Multiple Gyms"
              description="Manage multiple gym locations from one dashboard"
              icon="ri-building-2-line"
              color="orange"
              enabled={canManageMultipleGyms ?? false}
              href="/admin/multi-gym"
              premium={!canManageMultipleGyms}
            />
          </FeatureGate>

          {/* Communication Features */}
          <FeatureGate
            featureCode="COMMUNICATION_EMAIL"
            fallback={<DisabledFeatureCard title="Email Notifications" reason="Not included in your plan" />}
          >
            <FeatureCard
              title="Email Notifications"
              description="Send automated email notifications to members"
              icon="ri-mail-line"
              color="rose"
              enabled={true}
              href="/admin/communications/email"
            />
          </FeatureGate>

          <FeatureGate
            featureCode="COMMUNICATION_SMS"
            fallback={<DisabledFeatureCard title="SMS Notifications" reason="Upgrade to Pro plan" />}
          >
            <FeatureCard
              title="SMS Notifications"
              description="Send SMS notifications and reminders to members"
              icon="ri-message-line"
              color="cyan"
              enabled={false}
              href="/admin/communications/sms"
              premium={true}
            />
          </FeatureGate>

          {/* Advanced Features */}
          <FeatureGate
            featureCode="API_ACCESS"
            fallback={<DisabledFeatureCard title="API Access" reason="Upgrade to Enterprise plan" />}
          >
            <FeatureCard
              title="API Access"
              description="Access REST API for custom integrations"
              icon="ri-code-line"
              color="violet"
              enabled={false}
              href="/admin/api"
              premium={true}
            />
          </FeatureGate>

          <FeatureGate
            featureCode="CUSTOM_BRANDING"
            fallback={<DisabledFeatureCard title="Custom Branding" reason="Upgrade to Enterprise plan" />}
          >
            <FeatureCard
              title="Custom Branding"
              description="White-label branding and customization options"
              icon="ri-palette-line"
              color="pink"
              enabled={false}
              href="/admin/branding"
              premium={true}
            />
          </FeatureGate>
        </div>

        {/* Feature Limit Notifications */}
        <div className="space-y-4">
          <FeatureLimitNotification
            featureCode="CORE_MEMBER_MANAGEMENT"
            resourceType="maxMembers"
            currentCount={45}
          />
          <FeatureLimitNotification
            featureCode="CORE_PLAN_MANAGEMENT"
            resourceType="maxPlans"
            currentCount={2}
          />
        </div>
      </div>
    </div>
  );
}

// Feature Card Component
interface FeatureCardProps {
  title: string;
  description: string;
  icon: string;
  color: string;
  enabled: boolean;
  href: string;
  premium?: boolean;
}

function FeatureCard({ title, description, icon, color, enabled, href, premium }: FeatureCardProps) {
  const colorClasses = {
    green: 'from-green-500 to-emerald-500',
    blue: 'from-blue-500 to-cyan-500',
    yellow: 'from-yellow-500 to-orange-500',
    emerald: 'from-emerald-500 to-teal-500',
    indigo: 'from-indigo-500 to-blue-500',
    purple: 'from-purple-500 to-violet-500',
    teal: 'from-teal-500 to-cyan-500',
    orange: 'from-orange-500 to-red-500',
    rose: 'from-rose-500 to-pink-500',
    cyan: 'from-cyan-500 to-blue-500',
    violet: 'from-violet-500 to-purple-500',
    pink: 'from-pink-500 to-rose-500'
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -5 }}
      whileTap={{ scale: 0.98 }}
      className={`relative p-6 rounded-2xl border transition-all duration-300 cursor-pointer ${enabled
        ? 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
        : 'bg-gray-900/30 border-gray-800 opacity-75'
        }`}
    >
      {premium && (
        <div className="absolute -top-2 -right-2">
          <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full">
            PREMIUM
          </span>
        </div>
      )}

      <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${colorClasses[color as keyof typeof colorClasses]} mb-4 flex items-center justify-center`}>
        <i className={`${icon} text-white text-xl`}></i>
      </div>

      <h3 className={`text-lg font-semibold mb-2 ${enabled ? 'text-white' : 'text-gray-400'}`}>
        {title}
      </h3>

      <p className={`text-sm leading-relaxed ${enabled ? 'text-gray-300' : 'text-gray-500'}`}>
        {description}
      </p>

      <div className="mt-4 flex items-center justify-between">
        <span className={`text-xs font-medium ${enabled ? 'text-green-400' : 'text-gray-500'
          }`}>
          {enabled ? 'Available' : 'Not Available'}
        </span>

        {enabled && (
          <i className="ri-arrow-right-line text-gray-400 group-hover:text-white transition-colors"></i>
        )}
      </div>
    </motion.div>
  );
}

// Disabled Feature Card Component
interface DisabledFeatureCardProps {
  title: string;
  reason: string;
}

function DisabledFeatureCard({ title, reason }: DisabledFeatureCardProps) {
  return (
    <div className="relative p-6 rounded-2xl border border-gray-800 bg-gray-900/20 opacity-60">
      <div className="w-12 h-12 rounded-xl bg-gray-700 mb-4 flex items-center justify-center">
        <i className="ri-lock-line text-gray-400 text-xl"></i>
      </div>

      <h3 className="text-lg font-semibold mb-2 text-gray-400">
        {title}
      </h3>

      <p className="text-sm text-gray-500 mb-4">
        This feature is not available in your current plan.
      </p>

      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-red-400">
          {reason}
        </span>
        <button className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
          Upgrade →
        </button>
      </div>
    </div>
  );
}