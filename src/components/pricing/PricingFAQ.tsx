'use client';

import type { FAQItem } from '@/lib/pricing';
import { FAQ_ITEMS } from '@/lib/pricing';
import { useState } from 'react';

export default function PricingFAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const toggleFAQ = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <section className="py-24 relative">
            <div className="max-w-4xl mx-auto px-6">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-white mb-4">
                        Frequently Asked Questions
                    </h2>
                    <p className="text-xl text-gray-400">
                        Everything you need to know about RepSet pricing and plans
                    </p>
                </div>

                <div className="space-y-4">
                    {FAQ_ITEMS.map((faq: FAQItem, index: number) => (
                        <div
                            key={index}
                            className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden transition-all duration-300 hover:border-gray-700"
                        >
                            <button
                                onClick={() => toggleFAQ(index)}
                                className="w-full px-6 py-6 text-left flex items-center justify-between hover:bg-gray-800/20 transition-colors"
                            >
                                <h3 className="text-lg font-semibold text-white pr-4">
                                    {faq.question}
                                </h3>
                                <i className={`ri-arrow-${openIndex === index ? 'up' : 'down'}-s-line text-red-400 text-xl flex-shrink-0 transition-transform duration-300`}></i>
                            </button>
                            {openIndex === index && (
                                <div className="px-6 pb-6">
                                    <div className="border-t border-gray-800 pt-4">
                                        <p className="text-gray-300 leading-relaxed">
                                            {faq.answer}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Contact CTA */}
                <div className="text-center mt-16">
                    <div className="bg-gradient-to-r from-red-500/10 to-red-600/10 border border-red-500/20 rounded-2xl p-8">
                        <h3 className="text-2xl font-bold text-white mb-4">
                            Still have questions?
                        </h3>
                        <p className="text-gray-300 mb-6">
                            Can't find the answer you're looking for? Our friendly team is here to help.
                        </p>
                        <a
                            href="mailto:repset.onezy@gmail.com?subject=Support Request"
                            className="inline-flex items-center px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all duration-300 whitespace-nowrap"
                        >
                            <i className="ri-customer-service-2-line mr-2"></i>
                            Contact Support
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

export { PricingFAQ };

