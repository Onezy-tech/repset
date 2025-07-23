"use client";
import React, { useRef, useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import {
  Steps,
  Button,
  Card,
  Input,
  message,
  Row,
  Col,
  Select,
  Upload,
  Table,
  Divider,
  Switch,
  Typography,
  Spin,
  List,
  Tooltip,
  Tag,
  Avatar,
  Progress,
} from "antd";
import { motion, AnimatePresence } from "framer-motion";
import {
  EnvironmentOutlined,
  AimOutlined,
  UploadOutlined,
  InfoCircleOutlined,
  CheckCircleFilled,
  CameraOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import {
  GoogleMap,
  Libraries,
  Marker,
  useLoadScript,
} from "@react-google-maps/api";
import { api } from "@/trpc";
import { useUser } from "@clerk/nextjs";

const { Title, Text } = Typography;

const LIBRARIES: Libraries = ["places"];
const MAP_HEIGHT = 210;
const AUTOCOMPLETE_MINLEN = 3;
const MAP_OPTIONS = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
  gestureHandling: "greedy",
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: false,
};

const workingHoursSchema = z.object({
  day: z.string(),
  open: z.string(),
  close: z.string(),
  isOpen: z.boolean(),
});
const formSchema = z.object({
  name: z.string().min(2, "Gym name is required"),
  address: z.string().min(5, "Address is required"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional(),
  website: z.string().url("Website must be valid").optional().or(z.literal("")),
  timezone: z.string().min(1, "Timezone is required"),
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

const GOOGLE_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "YOUR_GOOGLE_MAPS_API_KEY";

// ---- Step Definitions ----
const STEPS = [
  {
    title: "Basic Info",
    icon: <EnvironmentOutlined />,
    tip: "Start with your gym’s core details",
  },
  {
    title: "Details",
    icon: <InfoCircleOutlined />,
    tip: "Add amenities & opening hours",
  },
  {
    title: "Finish",
    icon: <CameraOutlined />,
    tip: "Add images & review everything",
  },
];

// ----------- Address Autocomplete Input with Map -------------------
const AddressAutocompleteInputWithMap = ({
  value,
  onChange,
  lat,
  lng,
  setLatLng,
  apiKey,
}: {
  value: string;
  onChange: (val: string) => void;
  lat?: number;
  lng?: number;
  setLatLng: (lat: number, lng: number) => void;
  apiKey: string;
}) => {
  const [inputValue, setInputValue] = useState(value || "");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [focused, setFocused] = useState(false);

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: apiKey,
    libraries: LIBRARIES,
  });

  const autocomplete = api.googleMaps.autocomplete.useMutation();
  const placeDetails = api.googleMaps.placeDetails.useMutation();

  const fetchSuggestions = async (input: string) => {
    setSuggestions([]);
    if (!input || input.length < AUTOCOMPLETE_MINLEN) return;
    try {
      const data = await autocomplete.mutateAsync({ input });
      if (data?.predictions) setSuggestions(data.predictions);
    } catch {
      setSuggestions([]);
    }
  };

  const pickSuggestion = async (prediction: any) => {
    setLoading(true);
    try {
      const data = await placeDetails.mutateAsync({
        place_id: prediction.place_id,
      });
      if (data?.result?.geometry?.location) {
        const formatted_address = data.result.formatted_address;
        const location = data.result.geometry.location;
        onChange(formatted_address);
        setLatLng(location.lat, location.lng);
        setInputValue(formatted_address);
        setSuggestions([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const geocodeAddress = async (address: string) => {
    if (!address) return;
    setLoading(true);
    try {
      const data = await autocomplete.mutateAsync({ input: address });
      if (data?.predictions?.length > 0) {
        await pickSuggestion(data.predictions[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      message.error("Geolocation not supported in your browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatLng(lat, lng);
        try {
          const resp = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
          );
          const data = await resp.json();
          if (data.status === "OK" && data.results && data.results.length > 0) {
            onChange(data.results[0].formatted_address);
            setInputValue(data.results[0].formatted_address);
            message.success("Location found!");
          }
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        message.error("Unable to get current location.");
      }
    );
  };

  return (
    <div style={{ width: "100%", position: "relative" }}>
      <Spin spinning={!isLoaded || loading}>
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          <Input
            value={inputValue}
            onChange={async (e) => {
              setInputValue(e.target.value);
              onChange(e.target.value);
              await fetchSuggestions(e.target.value);
            }}
            placeholder="Type your gym's address…"
            size="large"
            prefix={<EnvironmentOutlined />}
            style={{
              width: "100%",
              fontWeight: 500,
              borderRadius: 12,
              background: "#f8fbff",
              border: "1.5px solid #d2e4fc",
              boxShadow: focused ? "0 0 0 2px #a8d1ff80" : "none",
              transition: "box-shadow .3s",
            }}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
              setTimeout(() => setFocused(false), 150);
              geocodeAddress(e.target.value);
            }}
            autoComplete="off"
            allowClear
          />
          <Tooltip title="Detect your current location">
            <Button
              icon={<AimOutlined />}
              onClick={useMyLocation}
              loading={loading}
              size="large"
              style={{
                background: "#f0f9ff",
                borderRadius: 10,
                fontWeight: 600,
                boxShadow: "0 2px 8px #bedcff40",
                border: "none",
              }}
            />
          </Tooltip>
        </div>
        <AnimatePresence>
          {focused && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              style={{
                position: "absolute",
                zIndex: 20,
                width: "100%",
                background: "#fff",
                borderRadius: 10,
                boxShadow: "0 8px 20px #3a6cff1c",
                marginTop: 2,
                maxHeight: 250,
                overflowY: "auto",
              }}
            >
              <List
                bordered={false}
                size="small"
                dataSource={suggestions}
                renderItem={(item) => (
                  <List.Item
                    style={{
                      cursor: "pointer",
                      padding: "10px 18px",
                      fontWeight: 500,
                      background: "#fff",
                    }}
                    onMouseDown={() => pickSuggestion(item)}
                  >
                    <span>
                      <EnvironmentOutlined style={{ color: "#0c64f5" }} />{" "}
                      <span style={{ color: "#1a2330" }}>
                        {item.description}
                      </span>
                    </span>
                  </List.Item>
                )}
              />
            </motion.div>
          )}
        </AnimatePresence>
        <div
          style={{
            width: "100%",
            height: MAP_HEIGHT,
            borderRadius: 14,
            marginTop: 10,
            boxShadow: "0 2px 14px #81b1fc1a",
            background: "#f8fafc",
            border: "1.5px solid #d3e5fc",
            overflow: "hidden",
            position: "relative",
          }}
        >
          {isLoaded && lat && lng ? (
            <GoogleMap
              mapContainerStyle={{ width: "100%", height: MAP_HEIGHT }}
              center={{ lat, lng }}
              zoom={16}
              options={{
                ...MAP_OPTIONS,
                gestureHandling: "greedy",
                clickableIcons: false,
              }}
            >
              <Marker
                position={{ lat, lng }}
                animation={window?.google?.maps?.Animation?.DROP}
                icon={{
                  url: "https://maps.gstatic.com/mapfiles/api-3/images/spotlight-poi2_hdpi.png",
                  scaledSize:
                    typeof window !== "undefined" &&
                    window.google &&
                    window.google.maps &&
                    window.google.maps.Size
                      ? new window.google.maps.Size(40, 40)
                      : undefined,
                }}
              />
            </GoogleMap>
          ) : (
            <div
              style={{
                width: "100%",
                height: MAP_HEIGHT,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#bbb",
                fontWeight: 500,
                fontSize: 17,
                letterSpacing: 0.05,
              }}
            >
              <EnvironmentOutlined style={{ fontSize: 32, color: "#dde" }} />{" "}
              <span style={{ marginLeft: 13 }}>
                Enter address to preview on map
              </span>
            </div>
          )}
        </div>
      </Spin>
    </div>
  );
};

// --- FormLabel ---
const FormLabel = ({
  label,
  error,
  children,
  required,
  hint,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) => (
  <div style={{ marginBottom: 17 }}>
    <label
      style={{
        fontWeight: 600,
        display: "block",
        marginBottom: 4,
        color: "#13375a",
        letterSpacing: 0.01,
      }}
    >
      {label} {required && <span style={{ color: "red" }}>*</span>}
      {hint && (
        <span
          style={{
            color: "#9ab0cd",
            marginLeft: 9,
            fontSize: 12,
            fontWeight: 400,
          }}
        >
          {hint}
        </span>
      )}
    </label>
    {children}
    {error && <div style={{ color: "#ff4d4f", fontSize: 13 }}>{error}</div>}
  </div>
);

// --- Main Page ---
export default function RegisterGymPage() {
  const router = useRouter();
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

  const { fields: imageFields } = useFieldArray({
    control,
    name: "images",
  });
  const { fields: workingHourFields } = useFieldArray({
    control,
    name: "workingHours",
  });

  // tRPC mutation
  const utils = api.useUtils();
  const { mutate: createGym, isLoading } = api.gym.createGym.useMutation({
    onSuccess: () => {
      utils.gym.getMyGyms.invalidate();
      message.success("🎉 Gym registered!");
      router.push("/dashboard");
    },
    onError: (err) => message.error(err.message || "Failed to register gym"),
  });

  const latitude = watch("latitude");
  const longitude = watch("longitude");

  // Progress bar for steps
  const stepPercent = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        background: "linear-gradient(110deg, #e7f1fc 0%, #f7fcff 100%)",
        padding: "36px 0",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <Card
          style={{
            maxWidth: 640,
            margin: "0 auto",
            borderRadius: 24,
            boxShadow: "0 8px 34px 0 #b3cdfc50",
            border: "1.5px solid #f3f6fa",
            padding: 0,
            background: "#fff",
          }}
          bodyStyle={{
            padding: "36px 40px 22px 40px",
            borderRadius: 24,
            background: "rgba(255,255,255,0.98)",
          }}
        >
          <Progress
            percent={stepPercent}
            showInfo={false}
            strokeColor="#1a75ff"
            style={{
              marginBottom: 26,
              borderRadius: 6,
              background: "#f4f7fa",
            }}
          />
          <Steps
            current={step}
            items={STEPS.map((s, idx) => ({
              title: (
                <span>
                  <span style={{ fontWeight: 600, fontSize: 16 }}>
                    {s.title}
                  </span>
                  <br />
                  <span
                    style={{ fontWeight: 400, fontSize: 12, color: "#8ca1b7" }}
                  >
                    {s.tip}
                  </span>
                </span>
              ),
              icon: s.icon,
            }))}
            responsive
            labelPlacement="vertical"
            style={{
              marginBottom: 34,
              maxWidth: 470,
              marginLeft: "auto",
              marginRight: "auto",
            }}
          />
          <form
            onSubmit={handleSubmit((data) => createGym(data))}
            autoComplete="off"
            style={{ minHeight: 460, marginBottom: 18 }}
          >
            <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.3 }}
                >
                  <FormLabel
                    label="Gym Name"
                    error={errors.name?.message}
                    required
                  >
                    <Controller
                      name="name"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          placeholder="e.g. Gold's Gym"
                          size="large"
                          style={{
                            borderRadius: 11,
                            background: "#f7fbff",
                            fontWeight: 500,
                            fontSize: 17,
                          }}
                          maxLength={32}
                          showCount
                        />
                      )}
                    />
                  </FormLabel>
                  <FormLabel
                    label="Address"
                    error={errors.address?.message}
                    required
                    hint="Type address or use map"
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
                          setLatLng={(lat, lng) => {
                            setValue("latitude", lat);
                            setValue("longitude", lng);
                          }}
                          apiKey={GOOGLE_API_KEY}
                        />
                      )}
                    />
                  </FormLabel>
                  <Row gutter={14}>
                    <Col xs={24} sm={12}>
                      <FormLabel label="Phone">
                        <Controller
                          name="phone"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              size="large"
                              style={{
                                borderRadius: 10,
                                background: "#f8fbff",
                              }}
                              placeholder="Contact Number"
                              maxLength={15}
                            />
                          )}
                        />
                      </FormLabel>
                    </Col>
                    <Col xs={24} sm={12}>
                      <FormLabel label="Email" error={errors.email?.message}>
                        <Controller
                          name="email"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              size="large"
                              style={{
                                borderRadius: 10,
                                background: "#f8fbff",
                              }}
                              placeholder="Gym Email"
                            />
                          )}
                        />
                      </FormLabel>
                    </Col>
                  </Row>
                  <Row gutter={14}>
                    <Col xs={24} sm={14}>
                      <FormLabel
                        label="Website"
                        error={errors.website?.message}
                        hint="(optional)"
                      >
                        <Controller
                          name="website"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              size="large"
                              style={{
                                borderRadius: 10,
                                background: "#f8fbff",
                                color: "#b8bec7",
                              }}
                              placeholder="https://yourgym.com"
                            />
                          )}
                        />
                      </FormLabel>
                    </Col>
                    <Col xs={24} sm={10}>
                      <FormLabel
                        label="Timezone"
                        error={errors.timezone?.message}
                        required
                      >
                        <Controller
                          name="timezone"
                          control={control}
                          render={({ field }) => (
                            <Select
                              {...field}
                              size="large"
                              showSearch
                              style={{
                                borderRadius: 10,
                                background: "#f8fbff",
                                width: "100%",
                              }}
                              placeholder="Asia/Kolkata"
                              options={[
                                {
                                  label: "Asia/Kolkata (IST)",
                                  value: "Asia/Kolkata",
                                },
                                { label: "UTC", value: "UTC" },
                                { label: "Asia/Dubai", value: "Asia/Dubai" },
                                {
                                  label: "America/New_York",
                                  value: "America/New_York",
                                },
                              ]}
                            />
                          )}
                        />
                      </FormLabel>
                    </Col>
                  </Row>
                </motion.div>
              )}
              {step === 1 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.3 }}
                >
                  <Divider orientation="left">Amenities</Divider>
                  <FormLabel
                    label="Amenities"
                    error={errors.amenities?.message}
                  >
                    <Controller
                      name="amenities"
                      control={control}
                      render={({ field }) => (
                        <Select
                          mode="tags"
                          style={{
                            width: "100%",
                            borderRadius: 11,
                            background: "#fafdff",
                          }}
                          placeholder="e.g. Pool, Free Weights, Cardio Zone"
                          tokenSeparators={[","]}
                          size="large"
                          value={field.value || []}
                          options={[
                            { value: "Pool", label: "Pool" },
                            { value: "Sauna", label: "Sauna" },
                            { value: "Free Weights", label: "Free Weights" },
                            { value: "Cardio Zone", label: "Cardio Zone" },
                            { value: "Parking", label: "Parking" },
                            { value: "Steam Room", label: "Steam Room" },
                            { value: "Locker Room", label: "Locker Room" },
                            {
                              value: "Personal Training",
                              label: "Personal Training",
                            },
                          ]}
                          onChange={field.onChange}
                          maxTagCount={3}
                          maxTagPlaceholder={(omitted) => (
                            <span style={{ color: "#70a6e9" }}>
                              +{omitted.length} more
                            </span>
                          )}
                          tagRender={(props) => (
                            <Tag
                              color="blue"
                              style={{
                                borderRadius: 9,
                                fontWeight: 500,
                                fontSize: 13,
                                marginRight: 2,
                              }}
                            >
                              {props.label}
                            </Tag>
                          )}
                        />
                      )}
                    />
                    <div
                      style={{ color: "#90a0bc", fontSize: 12, marginTop: 6 }}
                    >
                      <InfoCircleOutlined /> Type an amenity and press Enter, or
                      pick from suggestions.
                    </div>
                  </FormLabel>
                  <Divider orientation="left">Working Hours</Divider>
                  <Table
                    dataSource={workingHourFields}
                    pagination={false}
                    rowKey="id"
                    columns={[
                      {
                        title: "Day",
                        dataIndex: "day",
                        render: (_, rec, idx) => (
                          <Input value={rec.day} disabled />
                        ),
                      },
                      {
                        title: "Open",
                        dataIndex: "open",
                        render: (_, rec, idx) => (
                          <Controller
                            name={`workingHours.${idx}.open`}
                            control={control}
                            render={({ field }) => (
                              <Input
                                {...field}
                                type="time"
                                disabled={!rec.isOpen}
                              />
                            )}
                          />
                        ),
                      },
                      {
                        title: "Close",
                        dataIndex: "close",
                        render: (_, rec, idx) => (
                          <Controller
                            name={`workingHours.${idx}.close`}
                            control={control}
                            render={({ field }) => (
                              <Input
                                {...field}
                                type="time"
                                disabled={!rec.isOpen}
                              />
                            )}
                          />
                        ),
                      },
                      {
                        title: "Open/Closed",
                        dataIndex: "isOpen",
                        render: (_, rec, idx) => (
                          <Controller
                            name={`workingHours.${idx}.isOpen`}
                            control={control}
                            render={({ field }) => (
                              <Switch
                                checked={field.value}
                                onChange={(checked) => field.onChange(checked)}
                              />
                            )}
                          />
                        ),
                      },
                    ]}
                    size="middle"
                    bordered
                    style={{
                      borderRadius: 10,
                      marginTop: 12,
                      background: "#fafcff",
                    }}
                  />
                </motion.div>
              )}
              {step === 2 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.3 }}
                >
                  <Divider orientation="left">Images</Divider>
                  <Controller
                    name="images"
                    control={control}
                    render={({ field }) => (
                      <Upload
                        listType="picture-card"
                        fileList={field.value?.map((img, idx) => ({
                          uid: idx + "",
                          name: img.caption || `Image ${idx + 1}`,
                          status: "done",
                          url: img.url,
                        }))}
                        customRequest={async ({ file, onSuccess }) => {
                          setTimeout(() => {
                            const url = URL.createObjectURL(file as Blob);
                            field.onChange([
                              ...(field.value || []),
                              { url, order: field.value?.length || 0 },
                            ]);
                            onSuccess?.("ok");
                          }, 400);
                        }}
                        onRemove={(file) => {
                          field.onChange(
                            field.value?.filter((img) => img.url !== file.url)
                          );
                          return true;
                        }}
                        iconRender={() => <UploadOutlined />}
                        maxCount={6}
                        accept="image/*"
                      >
                        {field.value && field.value.length < 6 && "+ Upload"}
                      </Upload>
                    )}
                  />
                  <FormLabel label="Description" hint="Max 250 chars">
                    <Controller
                      name="description"
                      control={control}
                      render={({ field }) => (
                        <Input.TextArea
                          {...field}
                          rows={3}
                          maxLength={250}
                          showCount
                          placeholder="Describe your gym (optional)"
                          style={{
                            borderRadius: 10,
                            background: "#fafcff",
                            fontSize: 15,
                          }}
                        />
                      )}
                    />
                  </FormLabel>
                </motion.div>
              )}
            </AnimatePresence>
            <Row
              gutter={14}
              style={{
                marginTop: 32,
                textAlign: "center",
                justifyContent: "center",
              }}
            >
              <Col>
                <Button
                  disabled={step === 0}
                  onClick={() => setStep((s) => s - 1)}
                  style={{
                    minWidth: 110,
                    borderRadius: 9,
                    fontWeight: 500,
                    fontSize: 16,
                    background: "#f4f7fa",
                    border: "none",
                  }}
                >
                  Previous
                </Button>
              </Col>
              {step < STEPS.length - 1 && (
                <Col>
                  <Button
                    type="primary"
                    onClick={async () => {
                      let valid = false;
                      if (step === 0)
                        valid = await trigger(["name", "address", "timezone"]);
                      else if (step === 1)
                        valid = await trigger(["amenities", "workingHours"]);
                      else valid = true;
                      if (valid) setStep((s) => s + 1);
                    }}
                    style={{
                      minWidth: 110,
                      borderRadius: 9,
                      fontWeight: 500,
                      fontSize: 16,
                      boxShadow: "0 2px 14px 0 #a3d8ff2e",
                    }}
                  >
                    Next
                  </Button>
                </Col>
              )}
              {step === STEPS.length - 1 && (
                <Col>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={isLoading}
                    style={{
                      minWidth: 150,
                      borderRadius: 9,
                      fontWeight: 600,
                      fontSize: 17,
                      background: "#175aff",
                      boxShadow: "0 2px 16px 0 #479fff18",
                    }}
                  >
                    <CheckOutlined /> Register Gym
                  </Button>
                </Col>
              )}
            </Row>
          </form>
          <div
            style={{
              marginTop: 28,
              color: "#7385a2",
              fontSize: 14,
              textAlign: "center",
              borderTop: "1.5px solid #f0f4fa",
              paddingTop: 20,
            }}
          >
            <InfoCircleOutlined /> All fields marked{" "}
            <span style={{ color: "red" }}>*</span> are mandatory.
            <br />
            Website and images are optional, but adding them makes your gym
            stand out!
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
