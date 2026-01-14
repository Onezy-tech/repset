import ExplorePage from "@/components/main/explore/ExplorePage";
import { generateMetadata as genMeta } from "@/lib/seo";
import { Metadata } from "next";

export const metadata: Metadata = genMeta({
  title: "Explore Gyms - Find Your Perfect Fitness Center",
  description: "Discover gyms and fitness centers near you. Browse facilities, compare memberships, and find the perfect gym to achieve your fitness goals.",
  keywords: [
    "find gyms",
    "gym directory",
    "fitness centers near me",
    "gym search",
    "compare gyms",
    "gym memberships",
    "fitness facilities",
    "local gyms",
  ],
  url: "/explore",
  canonical: "/explore",
});

type Props = {};

const page = (props: Props) => {
  return <ExplorePage />;
};

export default page;
