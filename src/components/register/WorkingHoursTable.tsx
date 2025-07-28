"use client";

import React from "react";
import { Controller, Control } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type WorkingHour = {
  day: string;
  open: string;
  close: string;
  isOpen: boolean;
};

type Props = {
  fields: { id: string; day: string }[];
  control: Control<any>;
  watch: (field: string) => any;
};

export function WorkingHoursTable({ fields, control, watch }: Props) {
  return (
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
        {fields.map((f, idx) => (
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
  );
}
