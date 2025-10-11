'use client';

import { COMPARISON_FEATURES, PRICING_PLANS } from '@/lib/pricing/data';

export default function FeatureComparison() {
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
        <section className="py-16 relative">
            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center mb-12">
                    <h2 className="text-3xl font-bold text-white mb-4">
                        Feature Comparison
                    </h2>
                    <p className="text-lg text-gray-400">
                        Compare features across all plans
                    </p>
                </div>

                <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-800">
                                    <th className="text-left p-4 text-white font-semibold min-w-48">Feature</th>
                                    {PRICING_PLANS.map((plan) => (
                                        <th key={plan.id} className={`text-center p-4 text-white font-semibold min-w-32 ${plan.popular ? 'bg-red-500/10' : ''}`}>
                                            {plan.name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {COMPARISON_FEATURES.map((feature, index) => (
                                    <tr key={index} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                                        <td className="p-4 text-gray-300 font-medium">{feature.feature}</td>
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
            </div>
        </section>
    );
}

export { FeatureComparison };

