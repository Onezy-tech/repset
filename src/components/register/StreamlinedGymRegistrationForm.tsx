"use client";

import NetworkStatus from "@/components/ui/NetworkStatus";
import { useGymRegistrationAuthFlow } from "@/hooks/useAuthFlowRestoration";
import { useMapsAPI } from "@/hooks/useMapsAPI";
import { registrationPerformanceMonitor } from "@/lib/bundle-optimization";
import { RegistrationErrorHandler, withErrorHandling } from "@/lib/errors/registration-error-handler";
import {
  clearFormData,
  createAuthRedirectUrl,
  getFormData,
  isFormRestoration,
  saveFormData,
  type GymRegistrationFormData
} from "@/lib/form-persistence";
import {
  FormStateManager,
  MinimalGymData,
  convertToApiFormat,
  createEmptyMinimalGymData,
  sanitizeFormData,
  validateMinimalGymData,
} from "@/lib/form-state-manager";
import { useRequestDeduplication } from "@/lib/request-deduplication";
import { api } from "@/trpc";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import FormSubmissionProgress from "./FormSubmissionProgress";
import LazyMapPicker from "./LazyMapPicker";
import RegisterGymLayout from "./RegisterGymLayout";
import RegistrationFormSubmission from "./RegistrationFormSubmission";

export function StreamlinedGymRegistrationForm() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const [formData, setFormData] = useState<MinimalGymData>(createEmptyMinimalGymData());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isRestoringForm, setIsRestoringForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mapsAPI = useMapsAPI();
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [submissionProgress, setSubmissionProgress] = useState(0);
  const [submissionStage, setSubmissionStage] = useState<string>("");

  // Performance monitoring and request deduplication
  const { mutation } = useRequestDeduplication();

  // Use auth flow restoration hook
  const { restoredData, authFlowState, retryAuth } = useGymRegistrationAuthFlow();

  // Handle form restoration from authentication flow
  useEffect(() => {
    if (!isLoaded) return;

    // Check if this is a form restoration after authentication
    if (isFormRestoration() && isSignedIn) {
      setIsRestoringForm(true);
      const savedData = getFormData();

      if (savedData) {
        // Convert saved data to form format
        const restoredFormData: MinimalGymData = {
          name: savedData.name || '',
          description: savedData.description || '',
          email: savedData.email || '',
          phone: savedData.phone || '',
          website: savedData.website || '',
          address: savedData.address ? {
            street: savedData.address.street || '',
            city: savedData.address.city || '',
            state: savedData.address.state || '',
            postalCode: savedData.address.zipCode || '',
            country: savedData.address.country || 'US'
          } : {
            street: '',
            city: '',
            state: '',
            postalCode: '',
            country: 'US'
          },
          coordinates: savedData.coordinates ? {
            latitude: savedData.coordinates.lat,
            longitude: savedData.coordinates.lng
          } : null,
          operatingHours: savedData.operatingHours || {},
          amenities: savedData.amenities || [],
          services: savedData.services || []
        };

        setFormData(restoredFormData);
        toast.success("Welcome back! Your form data has been restored.");

        // Clear the saved data after restoration
        clearFormData();

        // Clean up URL parameters
        const url = new URL(window.location.href);
        url.searchParams.delete('form_restore');
        url.searchParams.delete('redirect_url');
        window.history.replaceState({}, '', url.toString());
      }

      setIsRestoringForm(false);
      return;
    }

    // Handle restored data from auth flow (existing logic)
    if (restoredData) {
      setFormData(restoredData);
      toast.success("Welcome back! Your form data has been restored.");
      return;
    }

    // Check for regular preserved data (non-auth flow)
    const preservedData = FormStateManager.getFormData();
    if (preservedData) {
      setFormData(preservedData);
      toast.info("Your form data has been restored from your previous session.");
    }
  }, [isLoaded, isSignedIn, restoredData]);

  // Handle auth flow errors
  useEffect(() => {
    if (authFlowState.error) {
      const errorMessage = authFlowState.error.retryable
        ? `${authFlowState.error.message} You can try again.`
        : authFlowState.error.message;

      toast.error(errorMessage);
    }
  }, [authFlowState.error]);

  // Auto-save form data to session storage
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.name || formData.email || formData.phone) {
        FormStateManager.saveFormData(formData);
      }
    }, 1000); // Debounce auto-save

    return () => clearTimeout(timeoutId);
  }, [formData]);

  const createGymMutation = api.gym.create.createMinimal.useMutation({
    onMutate: () => {
      // Start performance monitoring
      registrationPerformanceMonitor.start('gym-creation');
      setSubmissionProgress(0);
      setSubmissionStage("Validating form data...");
    },
    onSuccess: (result: any) => {
      // End performance monitoring
      const duration = registrationPerformanceMonitor.end('gym-creation');

      setSubmissionProgress(100);
      setSubmissionStage("Registration complete!");

      // Log result structure in development
      if (process.env.NODE_ENV === 'development') {
        console.log('[GymRegistration] Mutation result:', result);
        console.log('[GymRegistration] Gym ID:', result?.gym?.id);
        registrationPerformanceMonitor.report();
      }

      toast.success("🎉 Gym registered successfully! Redirecting to plan selection...");
      FormStateManager.clearFormData(); // Clear saved data on success
      RegistrationErrorHandler.clearStoredErrors(); // Clear any stored errors

      setTimeout(() => {
        // The mutation returns { gym: {...}, requiresPayment, redirectTo, ... }
        const gymId = result?.gym?.id;
        if (gymId) {
          console.log('[GymRegistration] Redirecting to:', `/gym/pending?gymId=${gymId}`);
          // Redirect to pending page to select plan, not dashboard
          router.push(`/gym/pending?gymId=${gymId}`);
        } else {
          console.warn('[GymRegistration] No gym ID found in result, redirecting without gymId');
          router.push('/gym/pending');
        }
      }, 1500);
    },
    onError: async (error: any) => {
      registrationPerformanceMonitor.end('gym-creation');
      setSubmissionProgress(0);
      setSubmissionStage("");

      // Use comprehensive error handling
      await RegistrationErrorHandler.handleSubmissionError(
        error,
        formData,
        async () => {
          // Retry callback - attempt submission again with deduplication
          const sanitizedData = sanitizeFormData(formData);
          const apiData = convertToApiFormat(sanitizedData);

          await mutation(
            'gym-creation-retry',
            () => createGymMutation.mutateAsync(apiData),
            apiData
          );
        }
      );
    },
  });

  const handleInputChange = (field: keyof MinimalGymData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleAddressChange = (field: keyof MinimalGymData['address'], value: string) => {
    setFormData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value
      }
    }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleLocationSelect = useCallback((lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      coordinates: {
        latitude: lat,
        longitude: lng
      }
    }));

    // Clear coordinates error
    if (errors.coordinates) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.coordinates;
        return newErrors;
      });
    }
  }, [errors.coordinates]);

  const getCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by this browser.");
      return;
    }

    setIsLoadingLocation(true);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes
        });
      });

      const { latitude, longitude } = position.coords;

      // Update coordinates immediately
      handleLocationSelect(latitude, longitude);

      // Try to reverse geocode to get address using Maps API with error handling
      const geocodeResult = await mapsAPI.reverseGeocode(
        latitude,
        longitude,
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
      );

      if (geocodeResult) {
        // Update form data with geocoded address
        setFormData(prev => ({
          ...prev,
          address: {
            street: geocodeResult.address.street || prev.address.street,
            city: geocodeResult.address.components.locality || prev.address.city,
            state: geocodeResult.address.components.administrativeAreaLevel1 || prev.address.state,
            postalCode: geocodeResult.address.components.postalCode || prev.address.postalCode,
            country: geocodeResult.address.components.country || prev.address.country,
          },
          coordinates: { latitude, longitude }
        }));

        toast.success("Location and address filled automatically!");
      } else {
        // Handle geocoding failure with fallback
        if (mapsAPI.fallback?.userMessage) {
        }

        // Still update coordinates even if geocoding fails
        setFormData(prev => ({
          ...prev,
          coordinates: { latitude, longitude }
        }));

        toast.success("Location coordinates set successfully!");
      }
    } catch (error) {
      let errorMessage = "Failed to get your location. ";

      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location access denied. Please enable location permissions and try again.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information is unavailable. Please check your GPS/location services.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out. Please try again or enter your address manually.";
            break;
        }
      } else {
        errorMessage += "You can still enter your address manually.";
      }

      toast.error(errorMessage);
    } finally {
      setIsLoadingLocation(false);
    }
  }, [handleLocationSelect]);

  const handleSubmit = useCallback(
    withErrorHandling(async () => {
      // Check authentication first
      if (!isLoaded) {
        toast.error("Please wait while we load your session...");
        return;
      }

      if (!isSignedIn) {
        // Save form data before redirecting to sign-in
        const formDataToSave: Partial<GymRegistrationFormData> = {
          name: formData.name,
          description: formData.description,
          email: formData.email,
          phone: formData.phone,
          website: formData.website,
          address: {
            street: formData.address.street,
            city: formData.address.city,
            state: formData.address.state,
            zipCode: formData.address.postalCode,
            country: formData.address.country,
          },
          coordinates: formData.coordinates ? {
            lat: formData.coordinates.latitude,
            lng: formData.coordinates.longitude
          } : undefined,
          operatingHours: formData.operatingHours,
          amenities: formData.amenities,
          services: formData.services,
        };

        saveFormData(formDataToSave);
        toast.info("Please sign in to complete your gym registration. Your form data will be saved.");

        // Redirect to sign-in with return URL
        const authUrl = createAuthRedirectUrl('/gym/register');
        router.push(authUrl);
        return;
      }

      // Validate form data
      setSubmissionStage("Validating form data...");
      setSubmissionProgress(10);

      const validationErrors = validateMinimalGymData(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors as Record<string, string>);
        setSubmissionProgress(0);
        setSubmissionStage("");
        toast.error("Please fix the errors in the form before submitting.");
        return;
      }

      setIsSubmitting(true);

      try {
        // Sanitize form data
        setSubmissionStage("Processing form data...");
        setSubmissionProgress(30);
        const sanitizedData = sanitizeFormData(formData);

        // Convert to API format
        setSubmissionStage("Preparing submission...");
        setSubmissionProgress(50);
        const apiData = convertToApiFormat(sanitizedData);

        // Submit with deduplication
        setSubmissionStage("Creating gym profile...");
        setSubmissionProgress(70);

        await mutation(
          'gym-creation',
          () => createGymMutation.mutateAsync(apiData),
          apiData
        );
      } finally {
        setIsSubmitting(false);
      }
    }, formData),
    [isLoaded, isSignedIn, formData, createGymMutation, mutation, router]
  );

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSubmit();
  };

  const formatPhoneNumber = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 5) return numbers;
    if (numbers.length <= 10)
      return `${numbers.slice(0, 5)} ${numbers.slice(5)}`;
    return `${numbers.slice(0, 5)} ${numbers.slice(5, 10)}`;
  };

  return (
    <RegisterGymLayout>
      {/* Network Status Indicator */}
      <NetworkStatus />

      <div className="w-full px-3 sm:px-6 py-12 sm:py-24">
        <div className="w-full max-w-7xl mx-auto">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8 sm:mb-12"
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Register Your Gym
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <form onSubmit={handleFormSubmit} className="space-y-6 sm:space-y-8">
              <div className="flex flex-col lg:flex-row gap-4 sm:gap-5" >
                <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 sm:p-6 w-full lg:w-1/3">

                  {/* Gym Name Section */}

                  <div className="text-white font-bold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
                    <i className="ri-building-line text-red-400"></i>
                    Gym Information
                  </div>

                  <div className="mb-6">
                    <label htmlFor="gymName" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                      Gym Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="gymName"
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="Enter your gym name"
                      className={[
                        "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                        errors.name
                          ? "border-red-500 focus:ring-red-500/20"
                          : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                      ].join(" ")}
                      maxLength={100}
                    />
                    {errors.name && (
                      <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.name}
                      </p>
                    )}
                  </div>


                  {/* Contact Information Section */}

                  <div className="text-white font-bold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base mt-8">
                    <i className="ri-phone-line text-red-400"></i>
                    Contact Information
                  </div>


                  {/* Phone Number */}
                  <div className="mb-5">
                    <label htmlFor="phone" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                      Phone Number <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', formatPhoneNumber(e.target.value))}
                      placeholder="+91 98765 43210"
                      className={[
                        "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                        errors.phone
                          ? "border-red-500 focus:ring-red-500/20"
                          : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                      ].join(" ")}
                    />
                    {errors.phone && (
                      <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* Email Address */}
                  <div className="mb-5">
                    <label htmlFor="email" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="info@yourgym.com"
                      className={[
                        "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                        errors.email
                          ? "border-red-500 focus:ring-red-500/20"
                          : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                      ].join(" ")}
                    />
                    {errors.email && (
                      <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.email}
                      </p>
                    )}
                  </div>


                </section>

                {/* Address & Location Section */}
                <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 sm:p-6 w-full" >
                  <div className="mb-3 sm:mb-4">
                    <div className="text-white font-bold flex items-center mb-2 text-sm sm:text-base">
                      <i className="ri-map-pin-line text-red-400"></i>
                      Address & Location
                    </div>
                  </div>

                  <div className="flex flex-col-reverse lg:flex-row justify-between gap-4 lg:gap-5">
                    <section className="w-full lg:w-[70%]">

                      <div className="grid grid-cols-1 gap-5">
                        {/* Address Form - Left Side */}
                        <div>
                          {/* Street Address */}
                          <div className="mb-5">
                            <label htmlFor="street" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                              Street Address <span className="text-red-400">*</span>
                            </label>
                            <input
                              id="street"
                              type="text"
                              value={formData.address.street}
                              onChange={(e) => handleAddressChange('street', e.target.value)}
                              placeholder="123, MG Road, Sector 15"
                              className={[
                                "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                                errors.street
                                  ? "border-red-500 focus:ring-red-500/20"
                                  : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                              ].join(" ")}
                            />
                            {errors.street && (
                              <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                                <i className="ri-error-warning-line" />
                                {errors.street}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                            {/* City */}
                            <div>
                              <label htmlFor="city" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                                City <span className="text-red-400">*</span>
                              </label>
                              <input
                                id="city"
                                type="text"
                                value={formData.address.city}
                                onChange={(e) => handleAddressChange('city', e.target.value)}
                                placeholder="Mumbai"
                                className={[
                                  "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                                  errors.city
                                    ? "border-red-500 focus:ring-red-500/20"
                                    : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                                ].join(" ")}
                              />
                              {errors.city && (
                                <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                                  <i className="ri-error-warning-line" />
                                  {errors.city}
                                </p>
                              )}
                            </div>

                            {/* State */}
                            <div>
                              <label htmlFor="state" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                                State/Province <span className="text-red-400">*</span>
                              </label>
                              <input
                                id="state"
                                type="text"
                                value={formData.address.state}
                                onChange={(e) => handleAddressChange('state', e.target.value)}
                                placeholder="Maharashtra"
                                className={[
                                  "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                                  errors.state
                                    ? "border-red-500 focus:ring-red-500/20"
                                    : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                                ].join(" ")}
                              />
                              {errors.state && (
                                <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                                  <i className="ri-error-warning-line" />
                                  {errors.state}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Postal Code */}
                            <div>
                              <label htmlFor="postalCode" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                                Postal Code <span className="text-red-400">*</span>
                              </label>
                              <input
                                id="postalCode"
                                type="text"
                                value={formData.address.postalCode}
                                onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                                placeholder="400001"
                                className={[
                                  "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border rounded-xl text-white text-sm sm:text-base placeholder-gray-400 outline-none focus:ring-2 transition-all",
                                  errors.postalCode
                                    ? "border-red-500 focus:ring-red-500/20"
                                    : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                                ].join(" ")}
                              />
                              {errors.postalCode && (
                                <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                                  <i className="ri-error-warning-line" />
                                  {errors.postalCode}
                                </p>
                              )}
                            </div>

                            {/* Country */}
                            <div>
                              <label htmlFor="country" className="block text-white font-semibold text-xs sm:text-sm mb-2">
                                Country <span className="text-red-400">*</span>
                              </label>
                              <select
                                id="country"
                                value={formData.address.country}
                                onChange={(e) => handleAddressChange('country', e.target.value)}
                                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white text-sm sm:text-base outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/15 appearance-none"
                              >
                                <option value="India">India</option>
                                <option value="United States">United States</option>
                                <option value="United Kingdom">United Kingdom</option>
                                <option value="Canada">Canada</option>
                                <option value="Australia">Australia</option>
                                <option value="Germany">Germany</option>
                                <option value="France">France</option>
                                <option value="Singapore">Singapore</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                    <section className="w-full lg:w-[30%]">
                      <div className="flex flex-col justify-around mb-6 lg:mb-0">
                        <div className="text-white font-bold flex justify-between items-center mb-3">
                          <h4 className="text-white font-semibold text-xs sm:text-sm">
                            Location on Map <span className="text-red-400">*</span>
                          </h4>
                          {formData.coordinates?.latitude && formData.coordinates?.longitude ? (
                            <span className="text-xs px-2 py-1 rounded-full bg-green-500/15 text-green-400 border border-green-500/30">
                              Set
                            </span>
                          ) : (<></>)}
                        </div>
                        {formData.coordinates?.latitude && formData.coordinates?.longitude ? (
                          <div className="py-2">
                            <LazyMapPicker
                              latitude={formData.coordinates?.latitude || undefined}
                              longitude={formData.coordinates?.longitude || undefined}
                              onLocationSelect={handleLocationSelect}
                              address={`${formData.address.street} ${formData.address.city} ${formData.address.state}`.trim()}
                            />

                            {errors.coordinates && (
                              <p className="mt-2 text-red-400 text-xs sm:text-sm flex items-center gap-2">
                                <i className="ri-error-warning-line" />
                                {errors.coordinates}
                              </p>
                            )}
                          </div>
                        ) : (

                          <div className="w-full h-[200px] sm:h-[220px] bg-gray-800/50 border border-gray-700 rounded-xl flex items-center justify-center">
                            <div className="text-center px-4">
                              <button
                                type="button"
                                onClick={getCurrentLocation}
                                disabled={isLoadingLocation}
                                className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isLoadingLocation ? (
                                  <>
                                    <i className="ri-loader-4-line animate-spin" />
                                    Getting location...
                                  </>
                                ) : (
                                  <>
                                    <i className="ri-navigation-line" />
                                    Use current location
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                      </div>


                    </section>
                  </div>

                  <div className="mt-6">
                    {/* Enhanced Submit Section with Error Handling */}

                    <RegistrationFormSubmission
                      formData={formData}
                      onSubmit={handleSubmit}
                      isSubmitting={isSubmitting || createGymMutation.isPending}
                      disabled={Object.keys(errors).length > 0}
                    />
                  </div>
                </section>
              </div>


              {/* Auth Error Recovery Section */}
              {authFlowState.error && authFlowState.error.retryable && (
                <div className="p-4 bg-yellow-900/20 border border-yellow-700/30 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <i className="ri-error-warning-line text-yellow-400 text-lg"></i>
                      <div>
                        <p className="text-yellow-400 font-medium">Authentication Issue</p>
                        <p className="text-yellow-300/80 text-sm">{authFlowState.error.message}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await retryAuth(formData);
                        } catch (error) {
                          toast.error("Retry failed. Please try again later.");
                        }
                      }}
                      className="px-4 py-2 bg-yellow-600/20 hover:bg-yellow-600/30 border border-yellow-500/30 rounded-lg text-yellow-400 text-sm transition-colors"
                    >
                      Retry Authentication
                    </button>
                  </div>
                </div>
              )}



            </form>
          </motion.div>
        </div>
      </div>

      {/* Enhanced Submission Progress */}
      <FormSubmissionProgress
        isSubmitting={isSubmitting || createGymMutation.isPending}
        progress={submissionProgress}
        stage={submissionStage}
        estimatedTime={3500}
      />
    </RegisterGymLayout>
  );
}
