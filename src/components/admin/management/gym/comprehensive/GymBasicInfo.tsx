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

const labelCls = "text-sm font-medium text-muted-foreground mb-2 block";
const valueCls = "text-sm text-foreground break-words";
const fieldShell = "space-y-2";

const InfoField: React.FC<{
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  isEditing?: boolean;
  editComponent?: React.ReactNode;
}> = ({ icon, label, value, isEditing, editComponent }) => (
  <div className={fieldShell}>
    <Label className={labelCls}>
      {icon && <span className="inline-flex items-center gap-2">
        {icon}
        {label}
      </span>}
      {!icon && label}
    </Label>
    {isEditing ? editComponent : (
      <div className={valueCls}>
        {value}
      </div>
    )}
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
        <CardContent className="space-y-6">
          {/* Row 1: Name & Phone */}
          <div className="grid gap-6 md:grid-cols-2">
            <InfoField
              label="Gym Name"
              value={gym.name || <span className="text-muted-foreground">Not provided</span>}
              isEditing={isEditing}
              editComponent={
                <Input
                  placeholder="Enter gym name"
                  value={formData.name}
                  onChange={(e) => handleInput("name", e.target.value)}
                />
              }
            />

            <InfoField
              icon={<Phone className="h-4 w-4" />}
              label="Phone"
              value={
                gym.phone ? (
                  <a
                    href={`tel:${gym.phone}`}
                    className="text-blue-400 hover:underline"
                  >
                    {gym.phone}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )
              }
              isEditing={isEditing}
              editComponent={
                <Input
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={(e) => handleInput("phone", e.target.value)}
                />
              }
            />
          </div>

          {/* Row 2: Email & Website */}
          <div className="grid gap-6 md:grid-cols-2">
            <InfoField
              icon={<Mail className="h-4 w-4" />}
              label="Email"
              value={
                gym.email ? (
                  <a
                    href={`mailto:${gym.email}`}
                    className="text-blue-400 hover:underline truncate block"
                    title={gym.email}
                  >
                    {gym.email}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )
              }
              isEditing={isEditing}
              editComponent={
                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) => handleInput("email", e.target.value)}
                />
              }
            />

            <InfoField
              icon={<Globe className="h-4 w-4" />}
              label="Website"
              value={
                gym.website ? (
                  <a
                    href={
                      /^https?:\/\//i.test(gym.website)
                        ? gym.website
                        : `https://${gym.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline truncate block"
                    title={gym.website}
                  >
                    {gym.website}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )
              }
              isEditing={isEditing}
              editComponent={
                <Input
                  placeholder="https://example.com"
                  value={formData.website}
                  onChange={(e) => handleInput("website", e.target.value)}
                />
              }
            />
          </div>

          {/* Row 3: Description */}
          <InfoField
            label="Description"
            value={
              gym.description ? (
                <p className={expanded ? "" : "line-clamp-3"}>
                  {gym.description}
                </p>
              ) : (
                <span className="text-muted-foreground">No description provided</span>
              )
            }
            isEditing={isEditing}
            editComponent={
              <Textarea
                rows={4}
                placeholder="Tell members what makes your gym special"
                value={formData.description}
                onChange={(e) => handleInput("description", e.target.value)}
              />
            }
          />

          {/* Row 4: Address */}
          <InfoField
            icon={<MapPin className="h-4 w-4" />}
            label="Address"
            value={
              gym.address ? (
                <address className="not-italic">
                  {gym.address}
                </address>
              ) : (
                <span className="text-muted-foreground">Not provided</span>
              )
            }
            isEditing={isEditing}
            editComponent={
              <Textarea
                rows={3}
                placeholder="Enter street, city, state, etc."
                value={formData.address}
                onChange={(e) => handleInput("address", e.target.value)}
              />
            }
          />

          {/* Row 5: Timezone & Status */}
          <div className="grid gap-6 md:grid-cols-2">
            <InfoField
              icon={<Clock className="h-4 w-4" />}
              label="Timezone"
              value={gym.timezone || <span className="text-muted-foreground">Not set</span>}
              isEditing={isEditing}
              editComponent={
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
              }
            />

            {expanded && (
              <div className={fieldShell}>
                <Label className={labelCls}>Status</Label>
                <Badge
                  variant={gym.status === "ACTIVE" ? "default" : "secondary"}
                  className="w-fit"
                >
                  {gym.status}
                </Badge>
              </div>
            )}
          </div>

          {/* Meta (only when expanded) */}
          {expanded && (
            <motion.div
              variants={fadeVariants}
              className="pt-4 border-t border-border"
            >
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span>
                  Created:{" "}
                  <span className="font-medium text-foreground">
                    {new Date(gym.createdAt).toLocaleDateString()}
                  </span>
                </span>
                <span>
                  Updated:{" "}
                  <span className="font-medium text-foreground">
                    {new Date(gym.updatedAt).toLocaleDateString()}
                  </span>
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
