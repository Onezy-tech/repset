"use client";

import PricingFAQ from './PricingFAQ';
import PricingHeader from './PricingHeader';
import PricingPlans from './PricingPlans';
import PlanComparator from './PlanComparator';
import Footer from '../main/home/Footer';

export function PricingPage() {
    return (
        <div className="min-h-screen  bg-gradient-to-br from-gray-950 via-gray-900 to-slate-950">
            {/* Pricing Header Section */}
            <PricingHeader />

            {/* Main Pricing Plans Section */}
            <PricingPlans />

            {/* Plan Comparison Section */}
            <PlanComparator />

            {/* FAQ Section */}
            <PricingFAQ />

            <Footer />

        </div>
    );
}

export default PricingPage;
