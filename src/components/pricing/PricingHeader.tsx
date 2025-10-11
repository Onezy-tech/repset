'use client';

export default function PricingHeader() {
    return (
        <section className="relative py-24 overflow-hidden">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute top-20 left-10 w-72 h-72 bg-red-500/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-20 right-10 w-96 h-96 bg-red-600/5 rounded-full blur-3xl"></div>
            </div>

            <div className="relative max-w-7xl mx-auto px-6 text-center">
                <div className="inline-flex items-center px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full text-red-400 text-sm font-medium mb-8">
                    <i className="ri-star-line mr-2"></i>
                    Choose Your Perfect Plan
                </div>

                <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
                    Simple, Transparent
                    <span className="block text-red-500">Pricing</span>
                </h1>

                <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-12">
                    Scale your gym business with RepSet's powerful management platform. Choose the plan that fits your needs and grow with confidence.
                </p>

                <div className="flex items-center justify-center space-x-4">
                    <div className="flex items-center text-gray-300">
                        <i className="ri-check-line text-green-400 mr-2"></i>
                        <span>No Setup Fees</span>
                    </div>
                    <div className="w-1 h-1 bg-gray-600 rounded-full"></div>
                    <div className="flex items-center text-gray-300">
                        <i className="ri-check-line text-green-400 mr-2"></i>
                        <span>Cancel Anytime</span>
                    </div>
                    <div className="w-1 h-1 bg-gray-600 rounded-full"></div>
                    <div className="flex items-center text-gray-300">
                        <i className="ri-check-line text-green-400 mr-2"></i>
                        <span>24/7 Support</span>
                    </div>
                </div>
            </div>
        </section>
    );
}

export { PricingHeader };
