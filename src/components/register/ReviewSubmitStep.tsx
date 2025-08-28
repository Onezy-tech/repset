"use client";

import { motion } from "framer-motion";

/** ===== Types ===== */
type DaySchedule = {
  isOpen: boolean;
  openTime: string; // "HH:mm"
  closeTime: string; // "HH:mm"
};
type WorkingHours = Record<
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday",
  DaySchedule
>;

type GymData = {
  basics: {
    gymName?: string;
    description?: string;
    timezone?: string;
  };
  contactLocation: {
    address?: string;
    city?: string;
    state?: string;
    phone?: string;
    email?: string;
    website?: string;
    latitude?: number;
    longitude?: number;
  };
  workingHours: WorkingHours;
  amenities: string[];
  branding: {
    logoUrl?: string;
    coverImageUrl?: string;
    galleryImages: Array<{
      url: string;
      caption: string;
      order: number;
    }>;
  };
  policies: {
    termsAccepted: boolean;
  };
};

interface ReviewSubmitStepProps {
  gymData: GymData;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitSuccess: boolean;
  errors?: { [key: string]: string };
}

/** ===== Helpers ===== */
const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const formatTime = (time?: string) => {
  if (!time) return "";
  const [h, m] = time.split(":");
  const hour = Number(h);
  if (Number.isNaN(hour)) return time;
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
};

const AMENITY_LABELS: Record<string, string> = {
  cardio: "Cardio Equipment",
  weights: "Free Weights",
  machines: "Strength Machines",
  functional: "Functional Training",
  olympic: "Olympic Lifting",
  lockers: "Lockers",
  showers: "Showers",
  sauna: "Sauna",
  steam: "Steam Room",
  pool: "Swimming Pool",
  "personal-training": "Personal Training",
  "group-classes": "Group Classes",
  nutrition: "Nutrition Counseling",
  massage: "Massage Therapy",
  childcare: "Childcare",
  parking: "Parking",
  wifi: "WiFi",
  cafe: "Café/Smoothie Bar",
  retail: "Retail Store",
  towels: "Towel Service",
};
const getAmenityDisplayName = (a: string) => AMENITY_LABELS[a] ?? a;

/** ===== Small UI Pieces ===== */
function SectionCard({
  title,
  iconClass,
  children,
  className = "",
}: {
  title: string;
  iconClass: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      className={`rounded-xl border border-gray-700/50 bg-gray-800/30 p-5 md:p-6 ${className}`}
    >
      <h3 className="mb-4 flex items-center gap-2 text-base md:text-lg font-semibold text-white">
        <i className={`${iconClass}`}></i>
        <span>{title}</span>
      </h3>
      {children}
    </motion.section>
  );
}

function StatRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | number;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="text-sm text-gray-400">{label}</span>
      <span
        className={`text-sm md:text-[15px] ${
          mono ? "font-mono" : "font-medium"
        } ${value ? "text-white" : "text-gray-500"}`}
      >
        {value || "Not provided"}
      </span>
    </div>
  );
}

function AmenityBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-lg bg-orange-500/20 px-2 py-1 text-xs text-orange-300">
      {children}
    </span>
  );
}

/** ===== Main Component ===== */
export default function ReviewSubmitStep({
  gymData,
  onSubmit,
  isSubmitting,
  submitSuccess,
}: ReviewSubmitStepProps) {
  const calculateCompleteness = () => {
    let completed = 0;
    const total = 7;

    if (
      gymData.basics.gymName &&
      gymData.basics.description &&
      gymData.basics.timezone
    )
      completed++;
    if (
      gymData.contactLocation.address &&
      gymData.contactLocation.city &&
      gymData.contactLocation.phone &&
      gymData.contactLocation.email &&
      typeof gymData.contactLocation.latitude === "number"
    )
      completed++;
    completed++; // Working hours defaults exist
    if (gymData.amenities.length > 0) completed++;
    if (
      gymData.branding.logoUrl ||
      gymData.branding.coverImageUrl ||
      gymData.branding.galleryImages.length > 0
    )
      completed++;
    if (gymData.policies.termsAccepted) completed++;
    completed++; // Review step

    return Math.round((completed / total) * 100);
  };

  const completeness = calculateCompleteness();

  if (submitSuccess) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-2xl px-4 py-10 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 220,
            damping: 15,
            delay: 0.1,
          }}
          className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-green-500"
        >
          <i className="ri-check-line text-4xl text-white" />
        </motion.div>

        <motion.h2
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-3 text-2xl md:text-3xl font-extrabold text-white"
        >
          Registration Submitted!
        </motion.h2>

        <p className="mx-auto mb-8 max-w-md text-sm md:text-base leading-relaxed text-gray-300">
          Your gym registration has been submitted successfully. Our team will
          review your application and get back to you within 24–48 hours.
        </p>

        <div className="mx-auto max-w-md rounded-xl border border-green-500/30 bg-green-500/10 p-5 text-left">
          <h3 className="mb-3 font-semibold text-green-400">What’s Next?</h3>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <i className="ri-mail-line mt-0.5 text-xs text-green-400" />
              You’ll receive a confirmation email shortly.
            </li>
            <li className="flex items-start gap-2">
              <i className="ri-time-line mt-0.5 text-xs text-green-400" />
              We’ll review your application within 24–48 hours.
            </li>
            <li className="flex items-start gap-2">
              <i className="ri-phone-line mt-0.5 text-xs text-green-400" />
              We may contact you if additional information is needed.
            </li>
            <li className="flex items-start gap-2">
              <i className="ri-check-double-line mt-0.5 text-xs text-green-400" />
              Once approved, you’ll get access to your admin dashboard.
            </li>
          </ul>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          Redirecting to homepage in a few seconds…
        </p>
      </motion.div>
    );
  }

  const name = gymData.basics.gymName ?? "";
  const urlSlug = name ? slugify(name) : "not-set";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto w-full max-w-7xl px-3 sm:px-4 md:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="mb-6 text-center">
        <h2 className="text-2xl md:text-3xl font-black text-white">
          Review &amp; Submit
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Review your gym information before submitting for approval.
        </p>

        {/* Completeness */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mx-auto mt-4 max-w-sm"
        >
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className="text-sm text-white/90">Profile Completeness</span>
            <span className="text-sm font-bold text-green-400">
              {completeness}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-gray-700"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completeness}
            aria-label="Profile completeness"
          >
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-400"
              initial={{ width: 0 }}
              animate={{ width: `${completeness}%` }}
              transition={{ duration: 0.8 }}
            />
          </div>
        </motion.div>
      </div>

      {/* Content grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {/* Basic Info (taller content) */}
        <SectionCard
          title="Basic Information"
          iconClass="ri-information-line text-blue-400"
          className="xl:col-span-1"
        >
          <div className="space-y-2">
            <StatRow label="Gym Name:" value={name} />
            <StatRow label="URL Slug:" value={`repset.com/gym/${urlSlug}`} />
            <div className="pt-1">
              <span className="text-sm text-gray-400">Description:</span>
              <div className="mt-1 max-h-20 overflow-y-auto">
                <p className="text-sm text-white/90 leading-relaxed break-words">
                  {gymData.basics.description || "Not provided"}
                </p>
              </div>
            </div>
            <StatRow
              label="Timezone:"
              value={gymData.basics.timezone || "Not selected"}
            />
          </div>
        </SectionCard>

        {/* Contact & Location */}
        <SectionCard
          title="Contact & Location"
          iconClass="ri-map-pin-line text-green-400"
          className="xl:col-span-1"
        >
          <div className="space-y-2">
            <div>
              <span className="text-sm text-gray-400">Address:</span>
              <p className="mt-1 text-sm text-white">
                {gymData.contactLocation.address || "Not provided"}
                {gymData.contactLocation.city
                  ? `, ${gymData.contactLocation.city}`
                  : ""}
                {gymData.contactLocation.state
                  ? `, ${gymData.contactLocation.state}`
                  : ""}
              </p>
            </div>
            <StatRow label="Phone:" value={gymData.contactLocation.phone} />
            <StatRow label="Email:" value={gymData.contactLocation.email} />
            {gymData.contactLocation.website && (
              <StatRow
                label="Website:"
                value={gymData.contactLocation.website}
              />
            )}
            {typeof gymData.contactLocation.latitude === "number" &&
              typeof gymData.contactLocation.longitude === "number" && (
                <StatRow
                  label="Coordinates:"
                  value={`${gymData.contactLocation.latitude.toFixed(
                    4
                  )}, ${gymData.contactLocation.longitude.toFixed(4)}`}
                  mono
                />
              )}
          </div>
        </SectionCard>

        {/* Working Hours (span on wide to balance visual height) */}
        <SectionCard
          title="Working Hours"
          iconClass="ri-time-line text-purple-400"
          className="xl:col-span-1"
        >
          <div className="space-y-1.5">
            {Object.entries(gymData.workingHours).map(([day, s]) => (
              <div key={day} className="flex items-center justify-between">
                <span className="capitalize text-sm text-gray-400">{day}:</span>
                <span className="text-sm text-white">
                  {s.isOpen
                    ? `${formatTime(s.openTime)} — ${formatTime(s.closeTime)}`
                    : "Closed"}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Amenities (wide on larger screens for wrapping chips) */}
        <SectionCard
          title={`Amenities (${gymData.amenities.length})`}
          iconClass="ri-service-line text-orange-400"
          className="md:col-span-2 xl:col-span-2"
        >
          {gymData.amenities.length ? (
            <div className="flex flex-wrap gap-2">
              {gymData.amenities.map((a, i) => (
                <AmenityBadge key={`${a}-${i}`}>
                  {getAmenityDisplayName(a)}
                </AmenityBadge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No amenities selected</p>
          )}
        </SectionCard>

        {/* Branding & Media */}
        <SectionCard
          title="Branding & Media"
          iconClass="ri-image-line text-pink-400"
          className="xl:col-span-1"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Logo:</span>
              <span
                className={`text-sm ${
                  gymData.branding.logoUrl ? "text-green-400" : "text-gray-500"
                }`}
              >
                {gymData.branding.logoUrl ? "Uploaded" : "Not uploaded"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Cover Image:</span>
              <span
                className={`text-sm ${
                  gymData.branding.coverImageUrl
                    ? "text-green-400"
                    : "text-gray-500"
                }`}
              >
                {gymData.branding.coverImageUrl ? "Uploaded" : "Not uploaded"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Gallery:</span>
              <span
                className={`text-sm ${
                  gymData.branding.galleryImages.length
                    ? "text-green-400"
                    : "text-gray-500"
                }`}
              >
                {gymData.branding.galleryImages.length} image
                {gymData.branding.galleryImages.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </SectionCard>

        {/* Compliance & Terms (stretch across two on md, one on xl to balance) */}
        <SectionCard
          title="Compliance & Terms"
          iconClass="ri-shield-check-line text-green-400"
          className="md:col-span-2 xl:col-span-1"
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full ${
                gymData.policies.termsAccepted ? "bg-green-500" : "bg-red-500"
              }`}
              aria-hidden
            >
              <i
                className={`${
                  gymData.policies.termsAccepted
                    ? "ri-check-line"
                    : "ri-close-line"
                } text-xs text-white`}
              />
            </div>
            <span
              className={`text-sm ${
                gymData.policies.termsAccepted
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              Terms &amp; Conditions{" "}
              {gymData.policies.termsAccepted ? "Accepted" : "Not Accepted"}
            </span>
          </div>
        </SectionCard>
      </div>

      {/* Submit */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="mt-6 text-center"
      >
        <div className="rounded-xl border border-red-500/30 bg-gradient-to-r from-red-500/10 to-red-600/10 p-6 md:p-8">
          <motion.div
            animate={{ scale: [1, 1.05, 1], rotate: [0, 3, -3, 0] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatType: "reverse",
            }}
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500 md:h-16 md:w-16"
            aria-hidden
          >
            <i className="ri-rocket-line text-xl md:text-2xl text-white" />
          </motion.div>

          <h3 className="mb-2 text-xl md:text-2xl font-extrabold text-white">
            Ready to Launch!
          </h3>
          <p className="mx-auto mb-5 max-w-xl text-sm md:text-base leading-relaxed text-gray-300">
            Once approved, you’ll gain access to the full Repset platform and
            can start managing your members.
          </p>

          <motion.button
            whileHover={{
              scale: !isSubmitting && gymData.policies.termsAccepted ? 1.02 : 1,
            }}
            whileTap={{
              scale: !isSubmitting && gymData.policies.termsAccepted ? 0.98 : 1,
            }}
            onClick={onSubmit}
            disabled={isSubmitting || !gymData.policies.termsAccepted}
            className={`mx-auto inline-flex items-center gap-2 rounded-xl px-6 py-3 text-base md:text-lg font-bold transition-all
              ${
                isSubmitting || !gymData.policies.termsAccepted
                  ? "cursor-not-allowed bg-gray-700 text-gray-500"
                  : "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25 hover:from-red-600 hover:to-red-700"
              }`}
            aria-disabled={isSubmitting || !gymData.policies.termsAccepted}
          >
            {isSubmitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Creating Your Gym…
              </>
            ) : (
              <>
                <i className="ri-send-plane-line" />
                Submit for Approval
              </>
            )}
          </motion.button>

          {!gymData.policies.termsAccepted && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 text-xs text-red-400"
            >
              <i className="ri-error-warning-line mr-1" />
              Please accept the terms and conditions to continue.
            </motion.p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
