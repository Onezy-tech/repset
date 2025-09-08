/**
 * Gym basic information (Comfort UI)
 * - Airier spacing & better type scale
 * - Definition-list layout for scannability
 * - Clickable phone/email/website
 * - Subtle section dividers + glassy card
 * - Same props, queries, and form shape
 */

"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { calculateSectionCompletion } from "@/lib/gym-completion-utils";
import { cardVariants, fadeVariants } from "@/lib/motion-config";
import { api } from "@/trpc";
import { motion } from "framer-motion";
import {
    Building2,
    Clock,
    Edit3,
    Globe,
    Mail,
    MapPin,
    Phone,
    Save,
    X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import SectionCompletionIndicator from "./SectionCompletionIndicator";
import { GymBasicInfoForm } from "./types";

interface GymBasicInfoProps {
  gymId: string;
  expanded?: boolean;
  showCompletionIndicator?: boolean;
}

const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Mumbai",
  "Asia/Delhi",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
];

const labelCls = "text-[13px] font-medium text-muted-foreground tracking-wide";
const valueCls =
  "text-[15px] leading-relaxed text-slate-100 break-words selection:bg-red-500/20";
const fieldShell =
  "rounded-xl border border-white/5 bg-white/5 backdrop-blur-sm p-3.5";

const InfoRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}> = ({ icon, label, value }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-2">
      {icon}
      <span className={labelCls}>{label}</span>
      <div className={valueCls}>{value}</div>
    </div>
  </div>
);

const GymBasicInfo: React.FC<GymBasicInfoProps> = ({ gymId, expanded, showCompletionIndicator = false }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<GymBasicInfoForm>({
    name: "",
    description: "",
    phone: "",
    email: "",
    website: "",
    address: "",
    timezone: "",
  });

  const {
    data: gymResponse,
    isLoading,
    refetch,
  } = api.gym.byId.getGymById.useQuery({ id: gymId }, { enabled: !!gymId });
  const gym = gymResponse?.data;

  const updateGymMutation = api.gym.update.updateGym.useMutation({
    onSuccess: () => {
      toast.success("Gym information updated");
      setIsEditing(false);
      refetch();
    },
    onError: (error) => toast.error(error.message || "Update failed"),
  });

  useEffect(() => {
    if (gym) {
      setFormData({
        name: gym.name || "",
        description: gym.description || "",
        phone: gym.phone || "",
        email: gym.email || "",
        website: gym.website || "",
        address: gym.address || "",
        timezone: gym.timezone || "",
      });
    }
  }, [gym]);

  const handleInput = (k: keyof GymBasicInfoForm, v: string) =>
    setFormData((p) => ({ ...p, [k]: v }));

  const handleCancel = () => {
    if (gym) {
      setFormData({
        name: gym.name || "",
        description: gym.description || "",
        phone: gym.phone || "",
        email: gym.email || "",
        website: gym.website || "",
        address: gym.address || "",
        timezone: gym.timezone || "",
      });
    }
    setIsEditing(false);
  };

  const handleSave = async () => {
    await updateGymMutation.mutateAsync({ id: gymId, ...formData });
  };

  // Calculate completion status for this section
  const completionData = gym ? calculateSectionCompletion(gym, 'Basic Information') : null;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="py-5">
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl sm:col-span-2" />
        </CardContent>
      </Card>
    );
  }

  if (!gym) {
    return (
      <Card className="rounded-2xl border border-gray-800/60 bg-gray-900 backdrop-blur-xl">
        <CardContent className="py-10 text-center text-muted-foreground">
          Gym not found
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div variants={cardVariants} initial="initial" animate="animate">
      <Card>
        {/* Header */}
        <CardHeader className="flex flex-col gap-2 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl font-semibold">
              <Building2 className="h-5 w-5 text-slate-300" />
              Basic Information
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Contact details and facility information
            </p>
            {showCompletionIndicator && completionData && (
              <div className="mt-2">
                <SectionCompletionIndicator
                  sectionName="Basic Information"
                  isCompleted={completionData.isCompleted}
                  completionPercentage={completionData.completionPercentage}
                  priority="high"
                  size="sm"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  disabled={updateGymMutation.isPending}
                  className="gap-2"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={updateGymMutation.isPending}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="gap-2"
              >
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>

        {/* Content */}
        <CardContent className="space-y-8 pb-7">
          {/* Row 1: Name & Phone */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className={fieldShell}>
              <Label htmlFor="name" className={labelCls}>
                Gym Name
              </Label>
              {isEditing ? (
                <Input
                  id="name"
                  placeholder="Enter gym name"
                  value={formData.name}
                  onChange={(e) => handleInput("name", e.target.value)}
                  className="mt-2"
                />
              ) : (
                <div className={valueCls}>{gym.name}</div>
              )}
            </div>

            <div className={fieldShell}>
              <span className={labelCls}>Phone</span>
              {isEditing ? (
                <Input
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={(e) => handleInput("phone", e.target.value)}
                  className="mt-2"
                />
              ) : (
                <div className="mt-1.5">
                  <InfoRow
                    icon={<Phone className="h-4 w-4 text-muted-foreground" />}
                    label=""
                    value={
                      gym.phone ? (
                        <a
                          href={`tel:${gym.phone}`}
                          className="hover:underline"
                        >
                          {gym.phone}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Description (full width) */}
          <div className={fieldShell}>
            <Label htmlFor="description" className={labelCls}>
              Description
            </Label>
            {isEditing ? (
              <Textarea
                id="description"
                rows={4}
                placeholder="Tell members what makes your gym special"
                value={formData.description}
                onChange={(e) => handleInput("description", e.target.value)}
                className="mt-2"
              />
            ) : (
              <p
                className={`${valueCls} mt-1.5 ${
                  expanded ? "" : "line-clamp-4"
                }`}
              >
                {gym.description || (
                  <span className="text-muted-foreground">
                    No description provided
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Row 3: Address & Email */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className={fieldShell}>
              <Label htmlFor="address" className={labelCls}>
                Address
              </Label>
              {isEditing ? (
                <Textarea
                  id="address"
                  rows={3}
                  placeholder="Enter street, city, state, etc."
                  value={formData.address}
                  onChange={(e) => handleInput("address", e.target.value)}
                  className="mt-2"
                />
              ) : (
                <div className="mt-1.5 flex items-start gap-2">
                  <MapPin className="mt-1 h-4 w-4 text-muted-foreground" />
                  <address className={`${valueCls} not-italic`}>
                    {gym.address || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </address>
                </div>
              )}
            </div>

            <div className="grid gap-6">
              <div className={fieldShell}>
                <span className={labelCls}>Email</span>
                {isEditing ? (
                  <Input
                    type="email"
                    placeholder="Enter email address"
                    value={formData.email}
                    onChange={(e) => handleInput("email", e.target.value)}
                    className="mt-2"
                  />
                ) : (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    {gym.email ? (
                      <a
                        href={`mailto:${gym.email}`}
                        className={`${valueCls} hover:underline`}
                      >
                        {gym.email}
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className={fieldShell}>
                <span className={labelCls}>Website</span>
                {isEditing ? (
                  <Input
                    placeholder="https://example.com"
                    value={formData.website}
                    onChange={(e) => handleInput("website", e.target.value)}
                    className="mt-2"
                  />
                ) : (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    {gym.website ? (
                      <a
                        href={
                          /^https?:\/\//i.test(gym.website)
                            ? gym.website
                            : `https://${gym.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${valueCls} hover:underline`}
                      >
                        {gym.website}
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 4: Timezone + Status (when expanded) */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className={fieldShell}>
              <span className={labelCls}>Timezone</span>
              {isEditing ? (
                <div className="mt-2">
                  <Select
                    value={formData.timezone}
                    onValueChange={(v) => handleInput("timezone", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className={valueCls}>{gym.timezone}</span>
                </div>
              )}
            </div>

            {expanded && (
              <div className={fieldShell}>
                <span className={labelCls}>Status</span>
                <div className="mt-1.5">
                  <Badge
                    variant={gym.status === "ACTIVE" ? "default" : "secondary"}
                    className="px-2.5 py-1 text-xs"
                  >
                    {gym.status}
                  </Badge>
                </div>
              </div>
            )}
          </div>

          {/* Meta (only when expanded) */}
          {expanded && (
            <motion.div
              variants={fadeVariants}
              className="text-xs text-muted-foreground"
            >
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <span>
                  Created:{" "}
                  <strong className="font-medium text-slate-200">
                    {new Date(gym.createdAt).toLocaleDateString()}
                  </strong>
                </span>
                <span>
                  Updated:{" "}
                  <strong className="font-medium text-slate-200">
                    {new Date(gym.updatedAt).toLocaleDateString()}
                  </strong>
                </span>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GymBasicInfo;
