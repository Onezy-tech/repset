"use client";

import { motion } from "framer-motion";
import { useCallback, useMemo, useState } from "react";
import MapPickerHybrid from "./MapPickerHybrid";

interface ContactLocationStepProps {
  data: {
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
    email: string;
    website: string;
    latitude: number | undefined;
    longitude: number | undefined;
  };
  onChange: (data: Partial<ContactLocationStepProps["data"]>) => void;
  errors: { [key: string]: string };
}

export default function ContactLocationStep({
  data,
  onChange,
  errors,
}: ContactLocationStepProps) {
  const [countryQuery, setCountryQuery] = useState("");
  const [dialCode, setDialCode] = useState("+91");
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);

  const countries = useMemo(() => [
    "India",
    "United States",
    "United Kingdom",
    "Canada",
    "Australia",
    "Germany",
    "France",
    "Singapore",
    "Afghanistan",
    "Albania",
    "Algeria",
    "Argentina",
    "Armenia",
    "Austria",
    "Azerbaijan",
    "Bahrain",
    "Bangladesh",
    "Belarus",
    "Belgium",
    "Bolivia",
    "Bosnia and Herzegovina",
    "Brazil",
    "Bulgaria",
    "Cambodia",
    "Chile",
    "China",
    "Colombia",
    "Costa Rica",
    "Croatia",
    "Czech Republic",
    "Denmark",
    "Dominican Republic",
    "Ecuador",
    "Egypt",
    "Estonia",
    "Ethiopia",
    "Finland",
    "Georgia",
    "Ghana",
    "Greece",
    "Guatemala",
    "Honduras",
    "Hungary",
    "Iceland",
    "Indonesia",
    "Iran",
    "Iraq",
    "Ireland",
    "Israel",
    "Italy",
    "Japan",
    "Jordan",
    "Kazakhstan",
    "Kenya",
    "Kuwait",
    "Latvia",
    "Lebanon",
    "Lithuania",
    "Luxembourg",
    "Malaysia",
    "Mexico",
    "Morocco",
    "Netherlands",
    "New Zealand",
    "Nicaragua",
    "Nigeria",
    "Norway",
    "Pakistan",
    "Panama",
    "Paraguay",
    "Peru",
    "Philippines",
    "Poland",
    "Portugal",
    "Qatar",
    "Romania",
    "Russia",
    "Saudi Arabia",
    "Serbia",
    "Slovakia",
    "Slovenia",
    "South Africa",
    "South Korea",
    "Spain",
    "Sri Lanka",
    "Sweden",
    "Switzerland",
    "Thailand",
    "Turkey",
    "Ukraine",
    "United Arab Emirates",
    "Uruguay",
    "Venezuela",
    "Vietnam",
    "Yemen",
    "Zimbabwe",
  ], []);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => c.toLowerCase().includes(q));
  }, [countries, countryQuery]);

  const handleLocationSelect = (lat: number, lng: number) => {
    onChange({ latitude: lat, longitude: lng });
  };

  const normalizeWebsite = (v: string) => {
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return `https://${v}`;
  };

  const formatPhoneNumber = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 5) return numbers;
    if (numbers.length <= 10)
      return `${numbers.slice(0, 5)} ${numbers.slice(5)}`;
    return `${numbers.slice(0, 5)} ${numbers.slice(5, 10)}`;
  };

  const getCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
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
      onChange({ latitude, longitude });

      // Reverse geocode to get address using Google Maps API
      try {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
        );
        
        if (!response.ok) {
          throw new Error('Geocoding failed');
        }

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
          
          const address = [streetNumber, route].filter(Boolean).join(' ');

          // Update form data with geocoded address
          onChange({
            address: address || data.address,
            city: locality || data.city,
            state: administrativeAreaLevel1 || data.state,
            postalCode: postalCode || data.postalCode,
            country: country || data.country,
            latitude,
            longitude
          });
          
          // Show success feedback
          setLocationSuccess(true);
          setTimeout(() => setLocationSuccess(false), 3000);
        }
      } catch (geocodeError) {
        
        // Still update coordinates even if geocoding fails
        setLocationSuccess(true);
        setTimeout(() => setLocationSuccess(false), 3000);
      }
    } catch (error) {
      
      let errorMessage = "Failed to get your location. ";
      
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location access denied. Please enable location permissions in your browser settings and try again.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information is unavailable. Please check your GPS/location services.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out. Please try again or enter your address manually.";
            break;
        }
      } else {
        errorMessage += "You can still enter your address manually below.";
      }
      
      // Show a more user-friendly notification instead of alert
      const notification = document.createElement('div');
      notification.className = 'fixed top-4 right-4 bg-red-500/90 text-white px-4 py-3 rounded-lg shadow-lg z-50 max-w-sm';
      notification.innerHTML = `
        <div class="flex items-start gap-2">
          <i class="ri-error-warning-line mt-0.5"></i>
          <div>
            <p class="font-medium text-sm">Location Error</p>
            <p class="text-xs opacity-90">${errorMessage}</p>
          </div>
        </div>
      `;
      document.body.appendChild(notification);
      
      // Remove notification after 5 seconds
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 5000);
    } finally {
      setIsLoadingLocation(false);
    }
  }, [data, onChange]);

  // Clear success message when user manually edits fields
  const handleAddressChange = (field: string, value: string) => {
    if (locationSuccess) {
      setLocationSuccess(false);
    }
    onChange({ [field]: value });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-black text-white">
          Contact & Location
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Help members find and contact your gym
        </p>
      </div>

      {/* Address & Map Layout */}
      <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold">Address & Location</h3>
          <div className="flex items-center gap-3">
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
                  <i className="ri-map-pin-line" />
                  Use current location
                </>
              )}
            </button>
            <span className="text-xs text-gray-400">
              Required <span className="text-red-400">*</span>
            </span>
          </div>
        </div>

        {/* Success notification */}
        {locationSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm"
          >
            <i className="ri-check-line" />
            Address filled from your current location
          </motion.div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Address Form - Left Side */}
          <div className="xl:col-span-2 space-y-4">
            {/* Street full width */}
            <div>
              <label
                htmlFor="addr"
                className="block text-white font-semibold text-sm"
              >
                Street Address <span className="text-red-400">*</span>
              </label>
              <input
                id="addr"
                type="text"
                value={data.address}
                onChange={(e) => handleAddressChange('address', e.target.value)}
                placeholder="123, MG Road, Sector 15"
                className={[
                  "mt-2 w-full px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                  errors.address
                    ? "border-red-500 focus:ring-red-500/20"
                    : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                ].join(" ")}
                aria-invalid={!!errors.address}
                aria-describedby={errors.address ? "addr-err" : undefined}
              />
              {errors.address && (
                <p
                  id="addr-err"
                  className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
                >
                  <i className="ri-error-warning-line" />
                  {errors.address}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* City */}
              <div>
                <label
                  htmlFor="city"
                  className="block text-white font-semibold text-sm"
                >
                  City <span className="text-red-400">*</span>
                </label>
                <input
                  id="city"
                  type="text"
                  value={data.city}
                  onChange={(e) => handleAddressChange('city', e.target.value)}
                  placeholder="Mumbai"
                  className={[
                    "mt-2 w-full px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                    errors.city
                      ? "border-red-500 focus:ring-red-500/20"
                      : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                  ].join(" ")}
                  aria-invalid={!!errors.city}
                  aria-describedby={errors.city ? "city-err" : undefined}
                />
                {errors.city && (
                  <p
                    id="city-err"
                    className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
                  >
                    <i className="ri-error-warning-line" />
                    {errors.city}
                  </p>
                )}
              </div>

              {/* State */}
              <div>
                <label
                  htmlFor="state"
                  className="block text-white font-semibold text-sm"
                >
                  State/Province <span className="text-red-400">*</span>
                </label>
                <input
                  id="state"
                  type="text"
                  value={data.state}
                  onChange={(e) => handleAddressChange('state', e.target.value)}
                  placeholder="Maharashtra"
                  className={[
                    "mt-2 w-full px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                    errors.state
                      ? "border-red-500 focus:ring-red-500/20"
                      : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                  ].join(" ")}
                  aria-invalid={!!errors.state}
                  aria-describedby={errors.state ? "state-err" : undefined}
                />
                {errors.state && (
                  <p
                    id="state-err"
                    className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
                  >
                    <i className="ri-error-warning-line" />
                    {errors.state}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Postal */}
              <div>
                <label
                  htmlFor="pin"
                  className="block text-white font-semibold text-sm"
                >
                  Postal Code <span className="text-red-400">*</span>
                </label>
                <input
                  id="pin"
                  inputMode="numeric"
                  type="text"
                  value={data.postalCode}
                  onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                  placeholder="400001"
                  className={[
                    "mt-2 w-full px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                    errors.postalCode
                      ? "border-red-500 focus:ring-red-500/20"
                      : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                  ].join(" ")}
                  aria-invalid={!!errors.postalCode}
                  aria-describedby={errors.postalCode ? "pin-err" : undefined}
                />
                {errors.postalCode && (
                  <p
                    id="pin-err"
                    className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
                  >
                    <i className="ri-error-warning-line" />
                    {errors.postalCode}
                  </p>
                )}
              </div>

              {/* Country filter input */}
              <div>
                <label className="block text-white font-semibold text-sm">
                  Filter Countries
                </label>
                <input
                  type="text"
                  value={countryQuery}
                  onChange={(e) => setCountryQuery(e.target.value)}
                  placeholder="Filter countries…"
                  className="mt-2 w-full px-3 py-2.5 rounded-xl bg-gray-800/50 border border-gray-700 text-gray-200 placeholder:text-gray-400 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                  aria-label="Filter countries"
                />
              </div>
            </div>

            {/* Country select */}
            <div>
              <label className="block text-white font-semibold text-sm">
                Country <span className="text-red-400">*</span>
              </label>
              <div className="mt-2 relative">
                <select
                  value={data.country}
                  onChange={(e) => handleAddressChange('country', e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-800/50 border border-gray-700 rounded-xl text-white outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/20 appearance-none pr-9"
                  aria-label="Country"
                >
                  {filteredCountries.map((country) => (
                    <option
                      key={country}
                      value={country}
                      className="bg-gray-900"
                    >
                      {country}
                    </option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
          </div>

          {/* Map - Right Side */}
          <div className="xl:col-span-1">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-white font-semibold text-sm">
                Location on Map <span className="text-red-400">*</span>
              </h4>
              {data.latitude && data.longitude ? (
                <span className="text-[11px] px-2 py-1 rounded-full bg-green-500/15 text-green-400 border border-green-500/30">
                  Confirmed
                </span>
              ) : (
                <span className="text-[11px] px-2 py-1 rounded-full bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
                  Not Set
                </span>
              )}
            </div>

            <MapPickerHybrid
              latitude={data.latitude}
              longitude={data.longitude}
              onLocationSelect={handleLocationSelect}
              address={`${data.address} ${data.city} ${data.state}`.trim()}
            />

            {errors.coordinates && (
              <p className="mt-2 text-red-400 text-xs flex items-center gap-2">
                <i className="ri-error-warning-line" />
                {errors.coordinates}
              </p>
            )}
          </div>
        </div>
        
        {/* Troubleshooting help */}
        <div className="mt-4 space-y-3">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-sm">
            <div className="flex items-center gap-2 text-blue-400 mb-2">
              <i className="ri-information-line" />
              <span className="font-medium">Address Autofill Available</span>
            </div>
            <p className="text-blue-200 text-xs">
              Click the "Use current location" button above to automatically fill your address fields, 
              even if the map doesn't display properly.
            </p>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-5 md:p-6">
        <h3 className="text-white font-bold mb-3">Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Phone */}
          <div>
            <label
              htmlFor="phone"
              className="block text-white font-semibold text-sm"
            >
              Phone Number <span className="text-red-400">*</span>
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                aria-label="Dial code"
                value={dialCode}
                onChange={(e) => setDialCode(e.target.value)}
                className="w-24 px-3 py-2.5 rounded-xl bg-gray-800/50 border border-gray-700 text-gray-200 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
              />
              <input
                id="phone"
                type="tel"
                value={data.phone.replace(/^\+\d+\s*/, "")}
                onChange={(e) =>
                  onChange({
                    phone: `${dialCode} ${formatPhoneNumber(e.target.value)}`,
                  })
                }
                placeholder="98765 43210"
                className={[
                  "flex-1 px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                  errors.phone
                    ? "border-red-500 focus:ring-red-500/20"
                    : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
                ].join(" ")}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-err" : undefined}
              />
            </div>
            {errors.phone && (
              <p
                id="phone-err"
                className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
              >
                <i className="ri-error-warning-line" />
                {errors.phone}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-white font-semibold text-sm"
            >
              Email Address <span className="text-red-400">*</span>
            </label>
            <input
              id="email"
              type="email"
              value={data.email}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="info@yourgym.in"
              className={[
                "mt-2 w-full px-3 py-2.5 bg-gray-800/50 border rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 transition",
                errors.email
                  ? "border-red-500 focus:ring-red-500/20"
                  : "border-gray-700 focus:border-red-500 focus:ring-red-500/15",
              ].join(" ")}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-err" : undefined}
            />
            {errors.email && (
              <p
                id="email-err"
                className="mt-1.5 text-red-400 text-xs flex items-center gap-2"
              >
                <i className="ri-error-warning-line" />
                {errors.email}
              </p>
            )}
          </div>
        </div>

        {/* Website */}
        <div className="mt-4">
          <label
            htmlFor="website"
            className="block text-white font-semibold text-sm"
          >
            Website{" "}
            <span className="text-gray-400 font-normal">(Optional)</span>
          </label>
          <input
            id="website"
            type="url"
            value={data.website}
            onChange={(e) => onChange({ website: e.target.value })}
            onBlur={(e) =>
              onChange({ website: normalizeWebsite(e.target.value) })
            }
            placeholder="https://www.yourgym.in"
            className="mt-2 w-full px-3 py-2.5 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/15 transition"
            aria-describedby="website-hint"
          />
          <p id="website-hint" className="mt-1.5 text-xs text-gray-500">
            We’ll add https:// automatically if you forget.
          </p>
        </div>
      </section>
    </motion.div>
  );
}
