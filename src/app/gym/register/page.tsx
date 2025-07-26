"use client";

import React, { useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api";
import { api } from "@/trpc";
import { useToast } from "@/components/ui/use-toast";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Upload } from "@/components/ui/upload";
import { Tooltip } from "@/components/ui/tooltip";
import { EnvironmentOutlined, AimOutlined, InfoCircleOutlined, CameraOutlined, CheckOutlined } from "lucide-react";

const LIBRARIES = ["places"] as const;
const MAP_HEIGHT = 210;
const AUTOCOMPLETE_MINLEN = 3;
const MAP_OPTIONS = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
  gestureHandling: "greedy",
} as const;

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
type GymForm = z.infer<typeof formSchema>;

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
  { title: "Basic Info", icon: <EnvironmentOutlined size={20} />, tip: "Start with your gym’s core details" },
  { title: "Details", icon: <InfoCircleOutlined size={20} />, tip: "Add amenities & opening hours" },
  { title: "Finish", icon: <CameraOutlined size={20} />, tip: "Add images & review everything" },
];

const GOOGLE_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

function AddressAutocompleteInputWithMap({ value, onChange, lat, lng, setLatLng }: any) {
  const [inputValue, setInputValue] = useState(value || "");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: GOOGLE_API_KEY,
    libraries: LIBRARIES,
  });
  const autocomplete = api.googleMaps.autocomplete.useMutation();
  const placeDetails = api.googleMaps.placeDetails.useMutation();

  const fetchSuggestions = async (input: string) => {
    setSuggestions([]);
    if (!input || input.length < AUTOCOMPLETE_MINLEN) return;
    const data = await autocomplete.mutateAsync({ input });
    setSuggestions(data.predictions || []);
  };
  const pick = async (item: any) => {
    setLoading(true);
    const data = await placeDetails.mutateAsync({ place_id: item.place_id });
    const loc = data.result.geometry.location;
    onChange(data.result.formatted_address);
    setLatLng(loc.lat, loc.lng);
    setInputValue(data.result.formatted_address);
    setSuggestions([]);
    setLoading(false);
  };

  return (
    <div className="relative w-full">
      <div className="flex gap-2 mb-2">
        <Input
          value={inputValue}
          onChange={e => {
            setInputValue(e.target.value);
            onChange(e.target.value);
            fetchSuggestions(e.target.value);
          }}
          placeholder="Type address..."
          className="flex-1"
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
        />
        <Button
          variant="secondary"
          onClick={() =>
            navigator.geolocation.getCurrentPosition(pos => {
              setLoading(true);
              const { latitude, longitude } = pos.coords;
              setLatLng(latitude, longitude);
              fetch(
                `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`
              )
                .then(r => r.json())
                .then(d => {
                  onChange(d.results[0].formatted_address);
                  setInputValue(d.results[0].formatted_address);
                })
                .finally(() => setLoading(false));
            })
          }
        >
          <AimOutlined />
        </Button>
      </div>

      {focused && suggestions.length > 0 && (
        <div className="absolute z-10 w-full bg-white shadow-md rounded-lg max-h-60 overflow-y-auto">
          {suggestions.map((s, i) => (
            <button key={i} onMouseDown={() => pick(s)} className="w-full text-left px-4 py-2 hover:bg-blue-50">
              <EnvironmentOutlined className="mr-2 text-blue-600" /> {s.description}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 w-full h-[210px] rounded-lg overflow-hidden border">
        {isLoaded && lat && lng ? (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: MAP_HEIGHT }}
            center={{ lat, lng }}
            zoom={16}
            options={MAP_OPTIONS}
          >
            <Marker position={{ lat, lng }} />
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <EnvironmentOutlined size={32} />{" "}
            <span className="ml-2">Enter address to preview</span>
          </div>
        )}
      </div>
    </div>
  );
}

function FormLabel({ label, error, required, hint, children }: any) {
  return (
    <div className="mb-4">
      <label className="block font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500">*</span>}
        {hint && <span className="ml-2 text-sm text-gray-400">{hint}</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}

export default function RegisterGymPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    trigger,
    watch,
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

  const { fields: imageFields } = useFieldArray({ name: "images", control });
  const { fields: workingFields } = useFieldArray({ name: "workingHours", control });

  const latitude = watch("latitude");
  const longitude = watch("longitude");

  const utils = api.useUtils();
  const { mutate: createGym, isLoading } = api.gym.createGym.useMutation({
    onSuccess() { 
      utils.gym.getMyGyms.invalidate();
      toast({ title: "🎉 Gym registered!" });
      router.push("/dashboard");
    },
    onError(err) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const percent = Math.round(((step + 1) / STEPS.length) * 100);

  const nextStep = async () => {
    let valid = false;
    if (step === 0) valid = await trigger(["name", "address", "timezone"]);
    else if (step === 1) valid = await trigger(["amenities", "workingHours"]);
    else valid = true;
    if (valid) setStep(s => s + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-xl mx-auto bg-white rounded-2xl shadow p-8"
      >
        <Progress value={percent} className="h-2 mb-6 rounded-full bg-gray-200" />
        <div className="grid grid-cols-3 gap-4 mb-6">
          {STEPS.map((s, i) => (
            <div key={i} className="text-center">
              <div
                className={`${
                  i === step ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500"
                } p-2 rounded-full inline-block`}
              >
                {s.icon}
              </div>
              <div
                className={`${i === step ? "text-gray-900" : "text-gray-400"} font-medium mt-2`}
              >
                {s.title}
              </div>
              <div className="text-xs text-gray-400">{s.tip}</div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit(data => createGym(data))}>
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <FormLabel label="Gym Name" required error={errors.name?.message}>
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
                  error={errors.address?.message}
                >
                  <Controller
                    name="address"
                    control={control}
                    render={({ field }) => (
                      <AddressAutocompleteInputWithMap
                        {...field}
                        lat={latitude}
                        lng={longitude}
                        setLatLng={(lat, lng) => {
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
                      render={({ field }) => <Input {...field} placeholder="Contact No." />}
                    />
                  </FormLabel>
                  <FormLabel label="Email" error={errors.email?.message}>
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
                      render={({ field }) => <Input {...field} placeholder="https://..." />}
                    />
                  </FormLabel>
                  <FormLabel label="Timezone" required error={errors.timezone?.message}>
                    <Controller
                      name="timezone"
                      control={control}
                      render={({ field }) => (
                        <Select {...field}>
                          <Select.Option value="Asia/Kolkata">IST</Select.Option>
                          <Select.Option value="UTC">UTC</Select.Option>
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
              >
                <Separator className="my-4" />
                <FormLabel label="Amenities">
                  <Controller
                    name="amenities"
                    control={control}
                    render={({ field }) => (
                      <Select multiple {...field} placeholder="e.g. Pool">
                        {["Pool", "Sauna", "Free Weights"].map(a => (
                          <Select.Option key={a} value={a}>
                            {a}
                          </Select.Option>
                        ))}
                      </Select>
                    )}
                  />
                </FormLabel>
                <Separator className="my-4" />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Day</TableHead>
                      <TableHead>Open</TableHead>
                      <TableHead>Close</TableHead>
                      <TableHead>Open</TableHead>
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
                              <Input {...field} type="time" disabled={!watch(`workingHours.${idx}.isOpen`)} />
                            )}
                          />
                        </TableCell>
                        <TableCell>
                          <Controller
                            name={`workingHours.${idx}.close`}
                            control={control}
                            render={({ field }) => (
                              <Input {...field} type="time" disabled={!watch(`workingHours.${idx}.isOpen`)} />
                            )}
                          />
                        </TableCell>
                        <TableCell>
                          <Controller
                            name={`workingHours.${idx}.isOpen`}
                            control={control}
                            render={({ field }) => <Switch {...field} checked={field.value} />}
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
              >
                <Separator className="my-4" />
                <Controller
                  name="images"
                  control={control}
                  render={({ field }) => (
                    <Upload
                      multiple
                      {...field}
                      onChange={files =>
                        field.onChange(
                          files.map((f, i) => ({ url: URL.createObjectURL(f), order: i }))
                        )
                      }
                    />
                  )}
                />
                <FormLabel label="Description" hint="Max 250 chars" error={errors.description?.message}>
                  <Controller name="description" control={control} render={({ field }) => <Textarea {...field} />} />
                </FormLabel>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
              Previous
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={nextStep}>Next</Button>
            ) : (
              <Button type="submit" isLoading={isLoading} icon={<CheckOutlined />}>
                Register Gym
              </Button>
            )}
          </div>
        </form>

        <p className="mt-6 text-sm text-center text-gray-500">
          <InfoCircleOutlined /> All fields marked <span className="text-red-500">*</span> are required.
        </p>
      </motion.div>
    </div>
  );
}
