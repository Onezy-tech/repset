"use client";

import NetworkStatus from "@/components/ui/NetworkStatus";
import { useGymRegistrationAuthFlow } from "@/hooks/useAuthFlowRestoration";
import { registrationPerformanceMonitor } from "@/lib/bundle-optimization";
import { RegistrationErrorHandler, withErrorHandling } from "@/lib/errors/registration-error-handler";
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
  const [formData, setFormData] = useState<MinimalGymData>(createEmptyMinimalGymData());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [submissionProgress, setSubmissionProgress] = useState(0);
  const [submissionStage, setSubmissionStage] = useState<string>("");
  
  // Performance monitoring and request deduplication
  const { mutation } = useRequestDeduplication();

  // Use auth flow restoration hook
  const { restoredData, authFlowState, retryAuth } = useGymRegistrationAuthFlow();

  // Load preserved form data on component mount
  useEffect(() => {
    // Handle restored data from auth flow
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
  }, [restoredData]);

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
    onSuccess: (gym: any) => {
      // End performance monitoring
      const duration = registrationPerformanceMonitor.end('gym-creation');
      
      setSubmissionProgress(100);
      setSubmissionStage("Registration complete!");
      
      toast.success("🎉 Gym registered successfully! Redirecting to your dashboard...");
      FormStateManager.clearFormData(); // Clear saved data on success
      RegistrationErrorHandler.clearStoredErrors(); // Clear any stored errors
      
      // Log performance metrics in development
      if (process.env.NODE_ENV === 'development') {
        
        registrationPerformanceMonitor.report();
      }
      
      setTimeout(() => {
        const gymId = gym?.id;
        if (gymId) {
          router.push(`/${gymId}/admin/dashboard`);
        } else {
          router.push('/dashboard');
        }
      }, 2000);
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
          
          return mutation(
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

      // Try to reverse geocode to get address
      try {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
        );
        
        if (response.ok) {
          const geocodeData = await response.json();
          
          if (geocodeData.results && geocodeData.results.length > 0) {
            const result = geocodeData.results[0];
            const components = result.address_components;
            
            // Extract address components
            let streetNumber = '';
            let route = '';
            let locality = '';
            let administrativeAreaLevel1 = '';
            let postalCode = '';
            let country = '';
            
            components.forEach((component: any) => {
              const types = component.types;
              if (types.includes('street_number')) {
                streetNumber = component.long_name;
              } else if (types.includes('route')) {
                route = component.long_name;
              } else if (types.includes('locality') || types.includes('sublocality')) {
                locality = component.long_name;
              } else if (types.includes('administrative_area_level_1')) {
                administrativeAreaLevel1 = component.long_name;
              } else if (types.includes('postal_code')) {
                postalCode = component.long_name;
              } else if (types.includes('country')) {
                country = component.long_name;
              }
            });
            
            const street = [streetNumber, route].filter(Boolean).join(' ');

            // Update form data with geocoded address
            setFormData(prev => ({
              ...prev,
              address: {
                street: street || prev.address.street,
                city: locality || prev.address.city,
                state: administrativeAreaLevel1 || prev.address.state,
                postalCode: postalCode || prev.address.postalCode,
                country: country || prev.address.country,
              },
              coordinates: { latitude, longitude }
            }));
            
            toast.success("Location and address filled automatically!");
          }
        }
      } catch (geocodeError) {
        // Still show success for coordinates even if geocoding fails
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
    [formData, createGymMutation, mutation]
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
      
      <div className="w-full px-6 py-12">
        <div className="mx-auto max-w-4xl">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Register Your Gym
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
              Get started quickly with just the essentials. You can add more details later from your dashboard.
            </p>
            
            {/* Information about the streamlined process */}
            <div className="mt-6 p-4 bg-blue-900/20 rounded-lg border border-blue-700/30">
              <div className="flex items-center justify-center gap-2 text-blue-400">
                <i className="ri-information-line text-lg"></i>
                <span className="text-sm">
                  Quick registration - only essential information required. Complete your profile later!
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-black/40 backdrop-blur-xl border border-gray-800/60 rounded-3xl p-8 md:p-12 shadow-2xl shadow-black/50"
          >
            <form onSubmit={handleFormSubmit} className="space-y-8">
              {/* Gym Name Section */}
              <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <i className="ri-building-line text-red-400"></i>
                  Gym Information
                </h3>
                
                <div>
                  <label htmlFor="gymName" className="block text-white font-semibold text-sm mb-2">
                    Gym Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="gymName"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter your gym name"
                    className={[
                      "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                      errors.name
                        ? "border-red-500 focus:ring-red-500/20"
                        : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                    ].join(" ")}
                    maxLength={100}
                  />
                  {errors.name && (
                    <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                      <i className="ri-error-warning-line" />
                      {errors.name}
                    </p>
                  )}
                </div>
              </section>

              {/* Address & Location Section */}
              <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-bold flex items-center gap-2">
                    <i className="ri-map-pin-line text-red-400"></i>
                    Address & Location
                  </h3>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={isLoadingLocation}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Address Form - Left Side */}
                  <div className="lg:col-span-2 space-y-4">
                    {/* Street Address */}
                    <div>
                      <label htmlFor="street" className="block text-white font-semibold text-sm mb-2">
                        Street Address <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="street"
                        type="text"
                        value={formData.address.street}
                        onChange={(e) => handleAddressChange('street', e.target.value)}
                        placeholder="123, MG Road, Sector 15"
                        className={[
                          "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                          errors.street
                            ? "border-red-500 focus:ring-red-500/20"
                            : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                        ].join(" ")}
                      />
                      {errors.street && (
                        <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                          <i className="ri-error-warning-line" />
                          {errors.street}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* City */}
                      <div>
                        <label htmlFor="city" className="block text-white font-semibold text-sm mb-2">
                          City <span className="text-red-400">*</span>
                        </label>
                        <input
                          id="city"
                          type="text"
                          value={formData.address.city}
                          onChange={(e) => handleAddressChange('city', e.target.value)}
                          placeholder="Mumbai"
                          className={[
                            "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                            errors.city
                              ? "border-red-500 focus:ring-red-500/20"
                              : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                          ].join(" ")}
                        />
                        {errors.city && (
                          <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                            <i className="ri-error-warning-line" />
                            {errors.city}
                          </p>
                        )}
                      </div>

                      {/* State */}
                      <div>
                        <label htmlFor="state" className="block text-white font-semibold text-sm mb-2">
                          State/Province <span className="text-red-400">*</span>
                        </label>
                        <input
                          id="state"
                          type="text"
                          value={formData.address.state}
                          onChange={(e) => handleAddressChange('state', e.target.value)}
                          placeholder="Maharashtra"
                          className={[
                            "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                            errors.state
                              ? "border-red-500 focus:ring-red-500/20"
                              : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                          ].join(" ")}
                        />
                        {errors.state && (
                          <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                            <i className="ri-error-warning-line" />
                            {errors.state}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Postal Code */}
                      <div>
                        <label htmlFor="postalCode" className="block text-white font-semibold text-sm mb-2">
                          Postal Code <span className="text-red-400">*</span>
                        </label>
                        <input
                          id="postalCode"
                          type="text"
                          value={formData.address.postalCode}
                          onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                          placeholder="400001"
                          className={[
                            "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                            errors.postalCode
                              ? "border-red-500 focus:ring-red-500/20"
                              : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                          ].join(" ")}
                        />
                        {errors.postalCode && (
                          <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                            <i className="ri-error-warning-line" />
                            {errors.postalCode}
                          </p>
                        )}
                      </div>

                      {/* Country */}
                      <div>
                        <label htmlFor="country" className="block text-white font-semibold text-sm mb-2">
                          Country <span className="text-red-400">*</span>
                        </label>
                        <select
                          id="country"
                          value={formData.address.country}
                          onChange={(e) => handleAddressChange('country', e.target.value)}
                          className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/15 appearance-none"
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

                  {/* Map - Right Side */}
                  <div className="lg:col-span-1">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-white font-semibold text-sm">
                        Location on Map <span className="text-red-400">*</span>
                      </h4>
                      {formData.coordinates.latitude && formData.coordinates.longitude ? (
                        <span className="text-xs px-2 py-1 rounded-full bg-green-500/15 text-green-400 border border-green-500/30">
                          Set
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded-full bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
                          Required
                        </span>
                      )}
                    </div>

                    <LazyMapPicker
                      latitude={formData.coordinates.latitude || undefined}
                      longitude={formData.coordinates.longitude || undefined}
                      onLocationSelect={handleLocationSelect}
                      address={`${formData.address.street} ${formData.address.city} ${formData.address.state}`.trim()}
                    />

                    {errors.coordinates && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.coordinates}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Contact Information Section */}
              <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <i className="ri-phone-line text-red-400"></i>
                  Contact Information
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Phone Number */}
                  <div>
                    <label htmlFor="phone" className="block text-white font-semibold text-sm mb-2">
                      Phone Number <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', formatPhoneNumber(e.target.value))}
                      placeholder="+91 98765 43210"
                      className={[
                        "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                        errors.phone
                          ? "border-red-500 focus:ring-red-500/20"
                          : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                      ].join(" ")}
                    />
                    {errors.phone && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* Email Address */}
                  <div>
                    <label htmlFor="email" className="block text-white font-semibold text-sm mb-2">
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="info@yourgym.com"
                      className={[
                        "w-full px-4 py-3 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition-all",
                        errors.email
                          ? "border-red-500 focus:ring-red-500/20"
                          : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                      ].join(" ")}
                    />
                    {errors.email && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <i className="ri-error-warning-line" />
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>
              </section>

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

              {/* Enhanced Submit Section with Error Handling */}
              <div className="pt-6 border-t border-gray-800/50">
                <RegistrationFormSubmission
                  formData={formData}
                  onSubmit={handleSubmit}
                  isSubmitting={isSubmitting || createGymMutation.isPending}
                  disabled={Object.keys(errors).length > 0}
                />
              </div>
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