import OptimizedRegistrationPage from "@/components/register/OptimizedRegistrationPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register Your Gym - Quick & Easy Setup | Repset",
  description: "Start your gym's digital transformation in minutes. Register with just the essentials and complete your profile later. Free trial available.",
  keywords: [
    "gym registration",
    "fitness center setup",
    "gym management software",
    "quick gym registration",
    "gym software trial",
    "fitness business setup"
  ],
  openGraph: {
    title: "Register Your Gym - Quick & Easy Setup | Repset",
    description: "Start your gym's digital transformation in minutes. Register with just the essentials and complete your profile later.",
    type: "website",
    url: "/gym/register",
    images: [
      {
        url: "/images/gym-registration-og.jpeg",
        width: 1200,
        height: 630,
        alt: "Repset Gym Registration - Quick Setup"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Register Your Gym - Quick & Easy Setup | Repset",
    description: "Start your gym's digital transformation in minutes. Register with just the essentials and complete your profile later.",
    images: ["/images/gym-registration-og.jpeg"]
  },
  robots: {
    index: true,
    follow: true
  },
  alternates: {
    canonical: "/gym/register"
  }
};

export default function StreamlinedRegisterGymPage() {
  return <OptimizedRegistrationPage />;
}
