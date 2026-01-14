import { generateMetadata as genMeta } from "@/lib/seo";
import { Metadata } from "next";
import FeaturesCTA from "../../../components/main/features/FeaturesCTA";
import FeaturesGrid from "../../../components/main/features/FeaturesGrid";
import FeaturesHero from "../../../components/main/features/FeaturesHero";

export const metadata: Metadata = genMeta({
    title: "Features - Complete Gym Management Solution",
    description: "Discover Repset's powerful features: membership management, workout tracking, payment processing, staff management, attendance tracking, and more. Everything you need to run a successful gym.",
    keywords: [
        "gym management features",
        "membership management",
        "workout tracking",
        "gym payment system",
        "staff management",
        "attendance tracking",
        "gym analytics",
        "member portal",
        "gym scheduling",
        "fitness tracking",
    ],
    url: "/features",
    canonical: "/features",
});

export default function FeaturesPage() {
    return (
        <main className="min-h-screen bg-gray-950">
            <FeaturesHero />
            <FeaturesGrid />
            <FeaturesCTA />
        </main>
    );
}
