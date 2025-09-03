'use client';

import { useState } from 'react';

export default function PlanComparison() {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  
  const plans = [
    {
      name: 'Basic',
      price: { monthly: 29.99, yearly: 299.99 },
      popular: false,
      features: [
        'Gym Access (6am-10pm)',
        'Basic Equipment Access',
        'Locker Room Access',
        'Mobile App',
        'Progress Tracking',
      ],
      limitations: [
        'No Personal Training',
        'No Guest Passes',
        'Limited Class Access'
      ]
    },
    {
      name: 'Premium Plus',
      price: { monthly: 49.99, yearly: 499.99 },
      popular: true,
      current: true,
      features: [
        'Unlimited Gym Access (24/7)',
        'All Equipment Access',
        'Personal Training (4/month)',
        'Unlimited Group Classes',
        'Nutrition Consulting',
        'Progress Tracking & Analytics',
        'Guest Passes (2/month)',
        'Premium Mobile Features',
        'Towel Service'
      ],
      limitations: []
    },
    {
      name: 'Elite',
      price: { monthly: 79.99, yearly: 799.99 },
      popular: false,
      features: [
        'Everything in Premium Plus',
        'Personal Training (8/month)',
        'Massage Therapy (2/month)',
        'Nutrition Meal Plans',
        'Priority Class Booking',
        'Guest Passes (5/month)',
        'Exclusive Elite Areas',
        'Supplement Discounts',
        'Recovery Suite Access'
      ],
      limitations: []
    }
  ];

  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Compare Plans</h2>
          <p className="text-gray-400">Choose the perfect plan for your fitness journey</p>
        </div>
        
        <div className="flex items-center bg-gray-700/50 rounded-lg p-1">
          <button 
            onClick={() => setBillingPeriod('monthly')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              billingPeriod === 'monthly' 
                ? 'bg-red-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button 
            onClick={() => setBillingPeriod('yearly')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              billingPeriod === 'yearly' 
                ? 'bg-red-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Yearly
            <span className="ml-1 text-xs bg-green-500/20 text-green-400 px-1 py-0.5 rounded">Save 17%</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan, index) => (
          <div 
            key={index} 
            className={`relative bg-gray-700/30 rounded-xl p-6 border transition-all duration-300 hover:scale-105 ${
              plan.current 
                ? 'border-red-500 bg-red-600/10' 
                : plan.popular 
                  ? 'border-yellow-500 bg-yellow-600/10' 
                  : 'border-gray-600 hover:border-gray-500'
            }`}
          >
            {plan.popular && !plan.current && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <span className="bg-yellow-500 text-black px-3 py-1 rounded-full text-xs font-bold">
                  Most Popular
                </span>
              </div>
            )}
            
            {plan.current && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                  Current Plan
                </span>
              </div>
            )}

            <div className="text-center mb-6">
              <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
              <div className="mb-4">
                <span className="text-3xl font-bold text-white">
                  ${plan.price[billingPeriod]}
                </span>
                <span className="text-gray-400 ml-1">
                  /{billingPeriod === 'monthly' ? 'month' : 'year'}
                </span>
              </div>
              
              {billingPeriod === 'yearly' && (
                <p className="text-sm text-green-400">
                  Save ${(plan.price.monthly * 12 - plan.price.yearly).toFixed(2)} per year
                </p>
              )}
            </div>

            <div className="space-y-3 mb-6">
              {plan.features.map((feature, featureIndex) => (
                <div key={featureIndex} className="flex items-center gap-3">
                  <i className="ri-check-line text-green-500 flex-shrink-0"></i>
                  <span className="text-gray-300 text-sm">{feature}</span>
                </div>
              ))}
              
              {plan.limitations.map((limitation, limitIndex) => (
                <div key={limitIndex} className="flex items-center gap-3">
                  <i className="ri-close-line text-red-500 flex-shrink-0"></i>
                  <span className="text-gray-400 text-sm">{limitation}</span>
                </div>
              ))}
            </div>

            <button 
              className={`w-full py-3 rounded-lg font-medium transition-colors ${
                plan.current
                  ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
              disabled={plan.current}
            >
              {plan.current ? 'Current Plan' : 'Select Plan'}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 p-4 bg-gray-700/30 rounded-xl">
        <div className="flex items-center gap-3 mb-2">
          <i className="ri-information-line text-blue-500"></i>
          <p className="font-medium text-white">Plan Changes</p>
        </div>
        <p className="text-sm text-gray-400">
          You can upgrade or downgrade your plan at any time. Changes will be prorated and reflected in your next billing cycle.
        </p>
      </div>
    </div>
  );
}