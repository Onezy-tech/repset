"use client";

import React from "react";
import { Controller, useFormContext, useFieldArray } from "react-hook-form";
import { Separator } from "@/components/ui/separator";
import { WorkingHoursTable } from "./WorkingHoursTable";
import { FormLabel } from "./FormLabel";
import { AmenitiesMultiInput } from "./AmenitiesMultiSelect";

export function StepDetails() {
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext();
  const { fields } = useFieldArray({ name: "workingHours", control });

  return (
    <div className="space-y-4">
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
      <Separator className="my-4" />

      <WorkingHoursTable
        fields={fields.map((field) => ({
          id: field.id,
          day: (field as any).day ?? "",
        }))}
        control={control}
        watch={watch}
      />
    </div>
  );
}
