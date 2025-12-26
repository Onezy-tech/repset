import FeaturesCTA from "../../../components/main/features/FeaturesCTA";
import FeaturesGrid from "../../../components/main/features/FeaturesGrid";
import FeaturesHero from "../../../components/main/features/FeaturesHero";

export default function FeaturesPage() {
    return (
        <main className="min-h-screen bg-gray-950">
            <FeaturesHero />
            <FeaturesGrid />
            <FeaturesCTA />
        </main>
    );
}
