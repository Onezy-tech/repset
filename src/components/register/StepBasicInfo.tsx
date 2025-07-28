"use client";

import React from "react";
import { Controller, useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { AddressAutocompleteInputWithMap } from "./AddressAutocompleteInputWithMap";
import { FormLabel } from "./FormLabel";

// You can expand this list as needed
const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
  { value: "America/New_York", label: "America/New_York (EST)" },
  { value: "Europe/London", label: "Europe/London (GMT)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST)" },
];

export function StepBasicInfo() {
  const {
    control,
    formState: { errors },
    setValue,
    watch,
  } = useFormContext();
  const latitude = watch("latitude");
  const longitude = watch("longitude");

  return (
    <div className="space-y-4">
      <FormLabel
        label="Gym Name"
        required
        error={errors.name?.message as string | undefined}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => <Input {...field} placeholder="Gold's Gym" />}
        />
      </FormLabel>

      <FormLabel
        label="Address"
        required
        hint="Type or use map"
        error={errors.address?.message as string | undefined}
      >
        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <AddressAutocompleteInputWithMap
              {...field}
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
        <FormLabel
          label="Email"
          error={errors.email?.message as string | undefined}
        >
          <Controller
            name="email"
            control={control}
            render={({ field }) => <Input {...field} placeholder="Gym Email" />}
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
          error={errors.timezone?.message as string | undefined}
        >
          <Controller
            name="timezone"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full">
                  {TIMEZONE_OPTIONS.find((opt) => opt.value === field.value)
                    ?.label || "Select timezone"}
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormLabel>
      </div>
    </div>
  );
}
