'use client';

import { COMPARISON_FEATURES, PRICING_PLANS } from '@/lib/pricing/data';
import { useState } from 'react';

export default function PlanComparator() {
  const [isOpen, setIsOpen] = useState(false);

  const renderFeatureValue = (value: string | number | boolean) => {
    if (value === '✅') {
      return <i className="ri-check-line text-green-400 text-xl"></i>;
    }
    if (value === '❌') {
      return <i className="ri-close-line text-gray-600 text-xl"></i>;
    }
    if (typeof value === 'boolean') {
      return value ? (
        <i className="ri-check-line text-green-400 text-xl"></i>
      ) : (
        <i className="ri-close-line text-gray-600 text-xl"></i>
      );
    }
    return <span className="text-gray-300 text-sm">{String(value)}</span>;
  };

  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            Compare All Plans
          </h2>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto">
            See exactly what's included in each plan to make the best choice for your gym
          </p>
        </div>

        {/* Toggle Button */}
        <div className="text-center mb-12">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex items-center px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all duration-300 whitespace-nowrap"
          >
            {isOpen ? 'Hide' : 'Show'} Detailed Comparison
            <i className={`ri-arrow-${isOpen ? 'up' : 'down'}-s-line ml-2`}></i>
          </button>
        </div>

        {/* Comparison Table */}
        {isOpen && (
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left p-6 text-white font-semibold min-w-64">Features</th>
                    {PRICING_PLANS.map((plan) => (
                      <th key={plan.id} className={`text-center p-6 text-white font-semibold min-w-32 ${plan.popular ? 'bg-red-500/10' : ''}`}>
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_FEATURES.map((feature, featureIndex) => (
                    <tr key={featureIndex} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                      <td className="p-4 text-gray-300">{feature.feature}</td>
                      {feature.values.map((value, valueIndex) => (
                        <td key={valueIndex} className={`p-4 text-center ${PRICING_PLANS[valueIndex]?.popular ? 'bg-red-500/5' : ''}`}>
                          {renderFeatureValue(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="text-center mt-16">
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-8 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-4">
              Still have questions?
            </h3>
            <p className="text-gray-400 mb-6">
              Our team is here to help you choose the perfect plan for your gym's unique needs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="mailto:repset.onezy@gmail.com?subject=Demo Request"
                className="inline-flex items-center justify-center px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all duration-300 whitespace-nowrap"
              >
                <i className="ri-phone-line mr-2"></i>
                Schedule a Demo
              </a>
              <a
                href="mailto:repset.onezy@gmail.com?subject=Sales Inquiry"
                className="inline-flex items-center justify-center px-6 py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-medium transition-all duration-300 whitespace-nowrap"
              >
                <i className="ri-chat-3-line mr-2"></i>
                Chat with Sales
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export { PlanComparator };
