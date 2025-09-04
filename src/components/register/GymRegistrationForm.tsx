"use client";

import { api } from "@/trpc";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import AmenitiesStep from "./AmenitiesStep";
import BasicInfoStep from "./BasicInfoStep";
import BrandingMediaStep from "./BrandingMediaStep";
import ContactLocationStep from "./ContactLocationStep";
import PoliciesComplianceStep from "./PoliciesComplianceStep";
import RegisterGymLayout from "./RegisterGymLayout";
import ReviewSubmitStep from "./ReviewSubmitStep";
import WorkingHoursStep from "./WorkingHoursStep";

// -----------------
// 1) UI State model
// -----------------
type GymData = {
  basics: {
    gymName: string;
    description: string;
    timezone: string;
  };
  contactLocation: {
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
    email: string;
    website: string;
    latitude: number | undefined;
    longitude: number | undefined;
  };
  workingHours: Record<
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday"
    | "saturday"
    | "sunday",
    { isOpen: boolean; openTime: string; closeTime: string }
  >;
  amenities: string[];
  branding: {
    logoUrl: string | undefined;
    coverImageUrl: string | undefined;
    galleryImages: Array<{
      url: string;
      caption: string;
      order: number;
    }>;
  };
  policies: { termsAccepted: boolean };
};

const initialGymData: GymData = {
  basics: { gymName: "", description: "", timezone: "Asia/Kolkata" },
  contactLocation: {
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    phone: "",
    email: "",
    website: "",
    latitude: undefined,
    longitude: undefined,
  },
  workingHours: {
    monday: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
    tuesday: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
    wednesday: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
    thursday: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
    friday: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
    saturday: { isOpen: true, openTime: "08:00", closeTime: "20:00" },
    sunday: { isOpen: false, openTime: "08:00", closeTime: "18:00" },
  },
  amenities: [],
  branding: { logoUrl: undefined, coverImageUrl: undefined, galleryImages: [] },
  policies: { termsAccepted: false },
};

// ------------------------------
// 2) Map UI → your API input
// ------------------------------
function mapToCreateGymInput(g: GymData) {
  // Convert step-model to API input format
  return {
    name: g.basics.gymName,
    address: [
      g.contactLocation.address,
      g.contactLocation.city,
      g.contactLocation.state,
      g.contactLocation.postalCode,
      g.contactLocation.country,
    ]
      .filter(Boolean)
      .join(", "),
    description: g.basics.description || undefined,
    phone: g.contactLocation.phone || undefined,
    email: g.contactLocation.email || undefined,
    website: g.contactLocation.website || undefined,
    latitude: g.contactLocation.latitude,
    longitude: g.contactLocation.longitude,
    timezone: g.basics.timezone,
    workingHours: Object.entries(g.workingHours)
      .filter(([, v]) => v.isOpen)
      .map(([day, v]) => ({
        day: day[0]?.toUpperCase() + day.slice(1), // Monday, Tuesday, ...
        open: v.openTime,
        close: v.closeTime,
        isOpen: true,
      })),
    amenities: g.amenities,
    logoUrl: g.branding.logoUrl,
    coverImageUrl: g.branding.coverImageUrl,
    galleryImages: g.branding.galleryImages,
  };
}

// ------------------------------
// 3) Page component
// ------------------------------
export function GymRegistrationForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [gymData, setGymData] = useState<GymData>(initialGymData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const steps = [
    "basics",
    "contact",
    "hours",
    "amenities",
    "branding",
    "policies",
    "review",
  ] as const;

  const update = <K extends keyof GymData>(k: K, patch: Partial<GymData[K]>) =>
    setGymData((prev) => ({ ...prev, [k]: { ...prev[k], ...patch } }));

  // ---- Validation borrowed from your new page.tsx (light) ----
  function validateCurrent(): boolean {
    const e: Record<string, string> = {};

    if (step === 0) {
      // Basic Info validation
      if (!gymData.basics.gymName.trim()) {
        e.gymName = "Gym name is required";
      } else if (gymData.basics.gymName.length > 100) {
        e.gymName = "Gym name must be less than 100 characters";
      }

      if (!gymData.basics.description.trim()) {
        e.description = "Description is required";
      } else if (gymData.basics.description.length < 20) {
        e.description = "Description must be at least 20 characters";
      }

      if (!gymData.basics.timezone) e.timezone = "Timezone is required";
    } else if (step === 1) {
      // Contact & Location validation
      const c = gymData.contactLocation;
      if (!c.address.trim()) e.address = "Street address is required";
      if (!c.city.trim()) e.city = "City is required";
      if (!c.state.trim()) e.state = "State/Province is required";
      if (!c.postalCode.trim()) e.postalCode = "Postal code is required";
      if (!c.phone.trim()) e.phone = "Phone number is required";
      if (!c.email.trim()) {
        e.email = "Email address is required";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) {
        e.email = "Please enter a valid email address";
      }

      if (c.website && c.website.trim() && !c.website.match(/^https?:\/\/.+/)) {
        e.website =
          "Please enter a valid website URL (starting with http:// or https://)";
      }

      if (c.latitude == undefined || c.longitude == undefined) {
        e.coordinates = "Please select your location on the map";
      }
    } else if (step === 2) {
      // Working Hours validation
      const hasOpenDays = Object.values(gymData.workingHours).some(
        (day) => day.isOpen
      );
      if (!hasOpenDays)
        e.workingHours = "Your gym must be open at least one day per week";

      // Validate time format for open days
      Object.entries(gymData.workingHours).forEach(([day, hours]) => {
        if (hours.isOpen) {
          if (!hours.openTime || !hours.closeTime) {
            e[`${day}Time`] = `Please set opening and closing times for ${day}`;
          } else if (hours.openTime >= hours.closeTime) {
            e[
              `${day}Time`
            ] = `Closing time must be after opening time for ${day}`;
          }
        }
      });
    } else if (step === 5) {
      // Policies validation
      if (!gymData.policies.termsAccepted)
        e.terms = "You must accept the terms and conditions to continue";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const onNext = () => {
    if (validateCurrent()) {
      setStep((s) => Math.min(s + 1, steps.length - 1));
      // Clear errors when successfully moving to next step
      setErrors({});
    }
  };
  const onPrev = () => setStep((s) => Math.max(s - 1, 0));



  // ---- Real tRPC mutation ----
  const createGymMutation = api.gym.create.createGym.useMutation({
    onSuccess: (result) => {
      console.log("Gym created successfully:", result);
      toast.success(
        "🎉 Gym registered successfully! Complete your subscription to proceed with approval."
      );
      setSubmitted(true);
      // Redirect to pending page with gym ID
      setTimeout(() => {
        router.push(`/gym/pending?gymId=${(result as any)?.data?.id}`);
      }, 2000);
    },
    onError: (error) => {
      console.error("Gym creation failed:", error);
      let errorMessage = "Failed to register gym. Please try again.";

      if (error.message.includes("UNAUTHORIZED")) {
        errorMessage = "Please sign in to register your gym.";
        // Redirect to sign in page
        setTimeout(() => {
          router.push("/sign-in");
        }, 2000);
      } else if (error.message.includes("BAD_REQUEST")) {
        errorMessage = error.message;
      } else if (error.message.includes("validation")) {
        errorMessage = "Please check your form data and try again.";
      }

      toast.error(errorMessage);
    },
  });

  const handleSubmit = async () => {
    if (!validateCurrent()) return;
    setSubmitting(true);
    try {
      const payload = mapToCreateGymInput(gymData);
      console.log("Submitting gym registration:", payload);
      await createGymMutation.mutateAsync(payload);
    } catch (error) {
      console.error("Gym registration error:", error);
      // Error handling is done in the mutation's onError callback
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Render current step ----
  const stepView = (() => {
    switch (step) {
      case 0:
        return (
          <BasicInfoStep
            data={gymData.basics}
            onChange={(d) => update("basics", d)}
            errors={errors}
          />
        );
      case 1:
        return (
          <ContactLocationStep
            data={gymData.contactLocation}
            onChange={(d) => update("contactLocation", d)}
            errors={errors}
          />
        );
      case 2:
        return (
          <WorkingHoursStep
            data={gymData.workingHours}
            onChange={(d) =>
              setGymData((prev) => ({ ...prev, workingHours: d }))
            }
            errors={errors}
          />
        );
      case 3:
        return (
          <AmenitiesStep
            data={gymData.amenities}
            onChange={(list) =>
              setGymData((prev) => ({ ...prev, amenities: list }))
            }
            errors={errors}
          />
        );
      case 4:
        return (
          <BrandingMediaStep
            data={gymData.branding}
            onChange={(d) => update("branding", d)}
            errors={errors}
          />
        );
      case 5:
        return (
          <PoliciesComplianceStep
            data={gymData.policies}
            onChange={(d) => update("policies", d)}
            errors={errors}
          />
        );
      default:
        return (
          <ReviewSubmitStep
            gymData={gymData}
            onSubmit={handleSubmit}
            isSubmitting={submitting || createGymMutation.isPending}
            submitSuccess={submitted}
            errors={errors}
          />
        );
    }
  })();

  return (
    <RegisterGymLayout>
      <div className="w-full px-6 py-12">
        <div className="mx-auto max-w-7xl">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Register Your Gym
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
              Join our platform and connect with fitness enthusiasts in your
              area. Let's get your gym set up in just a few simple steps.
            </p>
            
            {/* Information about the process */}
            <div className="mt-6 p-4 bg-blue-900/20 rounded-lg border border-blue-700/30">
              <div className="flex items-center justify-center gap-2 text-blue-400">
                <i className="ri-information-line text-lg"></i>
                <span className="text-sm">
                  Your registration will be reviewed and you'll be notified once approved.
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-black/40 backdrop-blur-xl border border-gray-800/60 rounded-3xl p-8 md:p-12 shadow-2xl shadow-black/50"
          >
            {/* Progress Indicator */}
            <div className="mb-12">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-red-500 to-red-600 flex items-center justify-center text-white font-bold">
                    {step + 1}
                  </div>
                  <div>
                    <span className="text-white font-semibold text-lg">
                      Step {step + 1} of {steps.length}
                    </span>
                    <p className="text-gray-400 text-sm">
                      {steps[step] ? steps[step].charAt(0).toUpperCase() + steps[step].slice(1) : ""}{" "}
                      Information
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-red-400 font-medium text-lg">
                    {Math.round(((step + 1) / steps.length) * 100)}%
                  </span>
                  <p className="text-gray-400 text-sm">Complete</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="relative">
                <div className="w-full h-3 bg-gray-800/60 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-red-500 via-red-600 to-red-500 rounded-full shadow-lg shadow-red-500/30"
                    initial={{ width: 0 }}
                    animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                </div>

                {/* Step Indicators */}
                <div className="flex justify-between mt-4">
                  {steps.map((stepName, index) => (
                    <div key={stepName} className="flex flex-col items-center">
                      <div
                        className={`w-3 h-3 rounded-full transition-all duration-300 ${
                          index <= step
                            ? "bg-red-500 shadow-lg shadow-red-500/50"
                            : "bg-gray-700"
                        }`}
                      />
                      <span
                        className={`text-xs mt-2 transition-colors duration-300 ${
                          index <= step
                            ? "text-red-400 font-medium"
                            : "text-gray-500"
                        }`}
                      >
                        {stepName.charAt(0).toUpperCase() + stepName.slice(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step Content */}
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="min-h-[500px]"
            >
              {stepView}
            </motion.div>

            {/* Navigation */}
            <div className="mt-12 pt-8 border-t border-gray-800/50">
              <div className="flex justify-between items-center gap-4">
                <button
                  onClick={onPrev}
                  disabled={step === 0}
                  className="px-8 py-4 rounded-xl border-2 border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white hover:bg-gray-800/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-3 font-medium"
                >
                  <i className="ri-arrow-left-line text-lg"></i>
                  Previous
                </button>

                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <i className="ri-information-line"></i>
                  <span>All fields marked with * are required</span>
                </div>

                {step < steps.length - 1 ? (
                  <button
                    onClick={onNext}
                    className="px-8 py-4 rounded-xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-semibold transition-all duration-200 flex items-center gap-3 shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:scale-105"
                  >
                    Continue
                    <i className="ri-arrow-right-line text-lg"></i>
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={
                      submitting ||
                      createGymMutation.isPending ||
                      !gymData.policies.termsAccepted
                    }
                    className="px-8 py-4 rounded-xl bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-3 shadow-lg shadow-green-500/25 hover:shadow-green-500/40 hover:scale-105 disabled:hover:scale-100"
                  >
                    {submitting || createGymMutation.isPending ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Creating Gym...
                      </>
                    ) : (
                      <>
                        <i className="ri-rocket-line text-lg"></i>
                        Register Gym
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </RegisterGymLayout>
  );
}
