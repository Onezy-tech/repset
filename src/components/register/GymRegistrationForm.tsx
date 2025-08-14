"use client";

import React, { useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Info, MapPin, Camera, Check, Loader2 } from "lucide-react";
import { AddressAutocompleteInputWithMap } from "./AddressAutocompleteInputWithMap";
import { FormLabel } from "./FormLabel";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AmenitiesMultiInput } from "./AmenitiesMultiSelect";
import { UploadImageInput } from "./UploadImageInput";
import { useFormErrorHandler } from "@/lib/errors";
import { api } from "@/trpc";

// SCHEMA & CONSTANTS
const workingHoursSchema = z.object({
  day: z.string(),
  open: z.string(),
  close: z.string(),
  isOpen: z.boolean(),
});

const formSchema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  website: z.string().url().optional().or(z.literal("")),
  timezone: z.string().min(1),
  amenities: z.array(z.string()).optional(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        order: z.number().optional(),
        caption: z.string().optional(),
      })
    )
    .optional(),
  description: z.string().max(250).optional(),
  workingHours: z.array(workingHoursSchema),
});
export type GymForm = z.infer<typeof formSchema>;

const DEFAULT_WORKING_HOURS = [
  { day: "Monday", open: "06:00", close: "22:00", isOpen: true },
  { day: "Tuesday", open: "06:00", close: "22:00", isOpen: true },
  { day: "Wednesday", open: "06:00", close: "22:00", isOpen: true },
  { day: "Thursday", open: "06:00", close: "22:00", isOpen: true },
  { day: "Friday", open: "06:00", close: "22:00", isOpen: true },
  { day: "Saturday", open: "08:00", close: "20:00", isOpen: true },
  { day: "Sunday", open: "08:00", close: "18:00", isOpen: false },
];

const STEPS = [
  {
    title: "Basic Info",
    icon: <MapPin size={20} />,
    tip: "Start with your gym’s core details",
  },
  {
    title: "Details",
    icon: <Info size={20} />,
    tip: "Add amenities & opening hours",
  },
  {
    title: "Finish",
    icon: <Camera size={20} />,
    tip: "Add images & review everything",
  },
];

const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata" },
  { value: "America/New_York", label: "America/New_York" },
  { value: "Europe/London", label: "Europe/London" },
  { value: "Australia/Sydney", label: "Australia/Sydney" },
];

export function GymRegistrationForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const { handleFormError } = useFormErrorHandler();

  const {
    control,
    formState: { errors },
    setValue,
    trigger,
    watch,
    handleSubmit,
  } = useForm<GymForm>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      address: "",
      latitude: undefined,
      longitude: undefined,
      phone: "",
      email: "",
      website: "",
      timezone: "Asia/Kolkata",
      amenities: [],
      images: [],
      description: "",
      workingHours: DEFAULT_WORKING_HOURS,
    },
    mode: "onTouched",
  });

  const { fields: workingFields } = useFieldArray({
    name: "workingHours",
    control,
  });

  const latitude = watch("latitude");
  const longitude = watch("longitude");

  // tRPC mutation for creating gym
  const createGymMutation = api.gym.create.createGym.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success("🎉 Gym registered successfully!");
        if (result.data) {
          router.push(`/admin/${result.data.id}/dashboard`);
        }
      } else {
        toast.error("Failed to register gym. Please try again.");
      }
    },
    onError: (error) => {
      handleFormError(error);
    },
  });

  // Handle final gym creation (only called on last step submit)
  const handleGymCreation = async () => {
    try {
      // Get current form values
      const formData = watch();

      // Transform form data to match API expectations
      const gymData = {
        name: formData.name,
        address: formData.address,
        description: formData.description,
        phone: formData.phone,
        email: formData.email,
        website: formData.website === "" ? undefined : formData.website,
        latitude: formData.latitude,
        longitude: formData.longitude,
        timezone: formData.timezone,
        workingHours: formData.workingHours?.filter((wh) => wh.isOpen) || [],
        amenities: formData.amenities || [],
        images:
          formData.images?.map((img, index) => ({
            url: img.url,
            caption: img.caption,
            order: img.order ?? index,
          })) || [],
      };

      await createGymMutation.mutateAsync(gymData);
    } catch (error) {
      // Error is already handled in onError callback
      console.error("Submit error:", error);
    }
  };

  // Dummy submit handler to prevent form submission
  const onSubmit = (data: GymForm) => {
    // This should never be called since we prevent default
    console.log("Form onSubmit called - this should not happen");
  };

  const percent = Math.round(((step + 1) / STEPS.length) * 100);

  const nextStep = async () => {
    let valid = false;
    if (step === 0) valid = await trigger(["name", "address", "timezone"]);
    else if (step === 1) valid = await trigger(["amenities", "workingHours"]);
    else if (step === 2) valid = await trigger(["images", "description"]);
    else valid = true;
    if (valid) setStep((s) => s + 1);
  };

  return (
    <div className="max-w-2xl mx-auto bg-white/95 rounded-2xl shadow-2xl p-8 overflow-y-auto w-full">
      <Progress value={percent} className="h-2 mb-6 rounded-full" />
      <div className="grid grid-cols-3 gap-4 mb-8">
        {STEPS.map((s, i) => (
          <div key={i} className="text-center">
            <div
              className={`p-2 rounded-full inline-block shadow transition-all ${
                i === step
                  ? "bg-gradient-to-r from-red-600 to-orange-500 text-white scale-110"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {s.icon}
            </div>
            <div
              className={`mt-2 font-semibold text-base ${
                i === step ? "text-gray-900" : "text-gray-400"
              }`}
            >
              {s.title}
            </div>
            <div className="text-xs text-gray-400">{s.tip}</div>
          </div>
        ))}
      </div>
      <form
        className="text-black"
        onSubmit={
          step === STEPS.length - 1
            ? handleSubmit(onSubmit)
            : (e) => e.preventDefault()
        }
      >
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <FormLabel label="Gym Name" required error={errors.name?.message}>
                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} placeholder="Gold's Gym" />
                  )}
                />
              </FormLabel>
              <FormLabel
                label="Address"
                required
                hint="Type or use map"
                error={errors.address?.message}
              >
                <Controller
                  name="address"
                  control={control}
                  render={({ field }) => (
                    <AddressAutocompleteInputWithMap
                      value={field.value || ""}
                      onChange={field.onChange}
                      lat={latitude}
                      lng={longitude}
                      setLatLng={(lat: number, lng: number) => {
                        setValue("latitude", lat);
                        setValue("longitude", lng);
                      }}
                    />
                  )}
                />
              </FormLabel>
              <div className="grid grid-cols-2 gap-4">
                <FormLabel label="Phone">
                  <Controller
                    name="phone"
                    control={control}
                    render={({ field }) => (
                      <Input {...field} placeholder="Contact No." />
                    )}
                  />
                </FormLabel>
                <FormLabel label="Email" error={errors.email?.message}>
                  <Controller
                    name="email"
                    control={control}
                    render={({ field }) => (
                      <Input {...field} placeholder="Gym Email" />
                    )}
                  />
                </FormLabel>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <FormLabel label="Website">
                  <Controller
                    name="website"
                    control={control}
                    render={({ field }) => (
                      <Input {...field} placeholder="https://..." />
                    )}
                  />
                </FormLabel>
                <FormLabel
                  label="Timezone"
                  required
                  error={errors.timezone?.message}
                >
                  <Controller
                    name="timezone"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="w-full">
                          {TIMEZONE_OPTIONS.find((t) => t.value === field.value)
                            ?.label || "Select timezone"}
                        </SelectTrigger>
                        <SelectContent>
                          {TIMEZONE_OPTIONS.map((tz) => (
                            <SelectItem key={tz.value} value={tz.value}>
                              {tz.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormLabel>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <Separator className="my-4" />
              <FormLabel label="Amenities">
                <Controller
                  name="amenities"
                  control={control}
                  render={({ field }) => (
                    <AmenitiesMultiInput
                      value={field.value || []}
                      onChange={field.onChange}
                    />
                  )}
                />
              </FormLabel>
              <Separator className="my-4 " />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Day</TableHead>
                    <TableHead>Open</TableHead>
                    <TableHead>Close</TableHead>
                    <TableHead>Open?</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workingFields.map((f, idx) => (
                    <TableRow key={f.id}>
                      <TableCell>{f.day}</TableCell>
                      <TableCell>
                        <Controller
                          name={`workingHours.${idx}.open`}
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              type="time"
                              disabled={!watch(`workingHours.${idx}.isOpen`)}
                            />
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <Controller
                          name={`workingHours.${idx}.close`}
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              type="time"
                              disabled={!watch(`workingHours.${idx}.isOpen`)}
                            />
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <Controller
                          name={`workingHours.${idx}.isOpen`}
                          control={control}
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          )}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <Separator className="my-4" />
              <FormLabel label="Images">
                <Controller
                  name="images"
                  control={control}
                  render={({ field }) => (
                    <UploadImageInput
                      value={field.value || []}
                      onChange={field.onChange}
                    />
                  )}
                />
              </FormLabel>
              <FormLabel
                label="Description"
                hint="Max 250 chars"
                error={errors.description?.message}
              >
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => <Textarea {...field} />}
                />
              </FormLabel>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between mt-6 gap-2">
          <Button
            variant="outline"
            type="button"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
            className="text-gray-600 border-gray-300 bg-gray-100"
          >
            Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={nextStep}
              className="bg-gradient-to-r from-red-600 to-orange-500 text-white"
            >
              Next
            </Button>
          ) : (
            <Button
              type="button"
              onClick={async () => {
                // Validate final step before submission
                const isValid = await trigger();
                if (isValid) {
                  await handleGymCreation();
                }
              }}
              disabled={createGymMutation.isPending}
              className="bg-gradient-to-r from-red-600 to-orange-500 text-white disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {createGymMutation.isPending ? (
                <>
                  <Loader2 className="inline-block mr-2 h-4 w-4 animate-spin" />
                  Creating Gym...
                </>
              ) : (
                <>
                  <Check className="inline-block mr-2" />
                  Register Gym
                </>
              )}
            </Button>
          )}
        </div>
      </form>

      <p className="mt-8 text-sm text-center text-gray-500 flex items-center justify-center gap-1">
        <Info size={16} /> All fields marked{" "}
        <span className="text-red-500">*</span> are required.
      </p>
    </div>
  );
}
