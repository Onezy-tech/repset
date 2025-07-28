"use client";

import React from "react";
import { Controller, useFormContext } from "react-hook-form";
import { Separator } from "@/components/ui/separator";
import { UploadImageInput } from "./UploadImageInput";
import { Textarea } from "@/components/ui/textarea";
import { FormLabel } from "./FormLabel";

export function StepFinish() {
  const {
    control,
    formState: { errors },
  } = useFormContext();

  return (
    <div className="space-y-4">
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
        error={errors.description?.message as string | undefined}
      >
        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <Textarea
              {...field}
              placeholder="Describe your gym..."
              maxLength={250}
            />
          )}
        />
      </FormLabel>
    </div>
  );
}
