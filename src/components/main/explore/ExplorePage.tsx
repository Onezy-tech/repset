"use client";
import { motion } from "framer-motion";
import {
    ChevronDown,
    DollarSign,
    Grid2x2,
    Map as MapIcon,
    MapPin,
    Search,
    SlidersHorizontal,
    Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import Footer from "../home/Footer";

// Mock data for gyms
const MOCK_GYMS = [
  {
    id: "1",
    name: "FitZone Premium",
    address: "123 Fitness Ave, Downtown",
    amenities: ["Pool", "Sauna", "Parking", "Trainers"],
    image:
      "https://readdy.ai/api/search-image?query=modern%20gym%20interior%20with%20state-of-the-art%20equipment%2C%20red%20accent%20lighting%2C%20dark%20industrial%20design%2C%20spacious%20workout%20area%20with%20treadmills%20and%20weight%20machines&width=400&height=300&seq=1&orientation=landscape",
    rating: 4.8,
    distance: "0.5 km away",
    price: 49,
  },
  {
    id: "2",
    name: "PowerLift Studio",
    address: "456 Strength St, Midtown",
    amenities: ["Trainers", "Parking", "Lockers"],
    image:
      "https://readdy.ai/api/search-image?query=strength%20training%20gym%20with%20barbells%20and%20dumbbells%2C%20industrial%20design%2C%20dark%20lighting%20with%20red%20accents%2C%20professional%20weightlifting%20equipment%20and%20mirrors&width=400&height=300&seq=2&orientation=landscape",
    rating: 4.6,
    distance: "1.2 km away",
    price: 35,
  },
  {
    id: "3",
    name: "Aqua Fitness Center",
    address: "789 Water Way, Uptown",
    amenities: ["Pool", "Sauna", "Showers", "Parking"],
    image:
      "https://readdy.ai/api/search-image?query=fitness%20center%20with%20swimming%20pool%2C%20dark%20modern%20design%20with%20red%20lighting%20accents%2C%20professional%20swimming%20lanes%20and%20poolside%20equipment&width=400&height=300&seq=3&orientation=landscape",
    rating: 4.9,
    distance: "2.1 km away",
    price: 65,
  },
  {
    id: "4",
    name: "CrossFit Revolution",
    address: "321 Athletic Blvd, Eastside",
    amenities: ["Trainers", "Classes", "Parking"],
    image:
      "https://readdy.ai/api/search-image?query=crossfit%20gym%20with%20functional%20training%20equipment%2C%20rope%20climbing%2C%20kettlebells%2C%20dark%20industrial%20atmosphere%20with%20red%20accent%20colors&width=400&height=300&seq=4&orientation=landscape",
    rating: 4.7,
    distance: "3 km away",
    price: 89,
  },
  {
    id: "5",
    name: "Zen Wellness Hub",
    address: "555 Mindful Path, Westside",
    amenities: ["Yoga", "Massage", "Sauna", "Parking"],
    image:
      "https://readdy.ai/api/search-image?query=wellness%20center%20with%20yoga%20studio%2C%20dark%20peaceful%20interior%20with%20red%20ambient%20lighting%2C%20meditation%20space%2C%20modern%20minimalist%20design&width=400&height=300&seq=5&orientation=landscape",
    rating: 4.5,
    distance: "1.8 km away",
    price: 55,
  },
  {
    id: "6",
    name: "Elite Sports Complex",
    address: "888 Champion Dr, Southside",
    amenities: ["Pool", "Trainers", "Classes", "Parking"],
    image:
      "https://readdy.ai/api/search-image?query=large%20sports%20complex%20with%20multiple%20workout%20areas%2C%20basketball%20court%2C%20dark%20modern%20equipment%20with%20red%20accent%20lighting%2C%20professional%20athletic%20facility&width=400&height=300&seq=6&orientation=landscape",
    rating: 4.8,
    distance: "2.5 km away",
    price: 75,
  },
];

// Animation variants
const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 },
};

// Parallax background effect
const useParallax = () => {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setOffset(window.scrollY * 0.5);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return offset;
};

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"grid" | "map">("grid");
  const [priceRange, setPriceRange] = useState([0, 200]);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"distance" | "price" | "rating">(
    "distance"
  );
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [showAmenitiesDropdown, setShowAmenitiesDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const parallaxOffset = useParallax();

  // Available filter options
  const locations = [
    "Downtown",
    "Midtown",
    "Uptown",
    "Eastside",
    "Westside",
    "Southside",
  ];
  const amenities = [
    "Pool",
    "Sauna",
    "Parking",
    "Trainers",
    "Classes",
    "Lockers",
    "Showers",
    "Yoga",
    "Massage",
  ];

  // Filter and sort gyms
  const filteredGyms = MOCK_GYMS.filter((gym) => {
    // Search query filter
    if (
      searchQuery &&
      !gym.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !gym.address.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }

    // Location filter
    if (selectedLocation && !gym.address.includes(selectedLocation)) {
      return false;
    }

    // Price range filter
    if (gym.price < (priceRange[0] ?? 0) || gym.price > (priceRange[1] ?? Infinity)) {
      return false;
    }

    // Amenities filter
    if (selectedAmenities.length > 0) {
      const hasAllAmenities = selectedAmenities.every((amenity) =>
        gym.amenities.includes(amenity)
      );
      if (!hasAllAmenities) {
        return false;
      }
    }

    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case "price":
        return a.price - b.price;
      case "rating":
        return b.rating - a.rating;
      case "distance":
      default:
        return parseFloat(a.distance) - parseFloat(b.distance);
    }
  });

  // Handle amenity toggle
  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity]
    );
  };

  // Handle search form submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled by the filter logic above
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".dropdown-container")) {
        setShowLocationDropdown(false);
        setShowAmenitiesDropdown(false);
        setShowSortDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle popular location clicks
  const handleLocationClick = (city: string) => {
    setSearchQuery(city);
    setSelectedLocation("");
  };

  return (
    <main className="bg-gray-900 text-white">
      {/* Hero Section */}
      <section className="min-h-[70vh] relative overflow-hidden flex items-center pt-16">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-100"
          style={{
            backgroundImage: `url("https://readdy.ai/api/search-image?query=Modern%20high-tech%20gym%20interior%20with%20people%20working%20out%2C%20red%20accent%20lighting%2C%20dark%20industrial%20design%2C%20futuristic%20fitness%20technology%2C%20motivational%20atmosphere&width=1920&height=1080&seq=explore-hero&orientation=landscape")`,
            transform: `translate(0px, ${parallaxOffset * 0.1}px) scale(1.05)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-gray-900/80 to-gray-900/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-red-900/20 via-transparent to-red-900/20" />

        {/* Mouse-reactive glow orbs */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-500/10 rounded-full blur-3xl"
            animate={{ x: parallaxOffset * 0.02, y: parallaxOffset * 0.02 }}
            transition={{ type: "spring", stiffness: 50, damping: 50 }}
          />
          <motion.div
            className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-red-600/5 rounded-full blur-3xl"
            animate={{ x: parallaxOffset * -0.01, y: parallaxOffset * -0.01 }}
            transition={{ type: "spring", stiffness: 30, damping: 30 }}
          />
        </div>

        <div className="container max-w-7xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <h1
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black text-white mb-6 leading-tight"
              style={{ fontFamily: "Rajdhani, sans-serif" }}
            >
              Find Your Perfect
              <br />
              <span className="bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent animate-pulse">
                FITNESS CENTER
              </span>
            </h1>
            <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto leading-relaxed">
              Discover gyms and fitness studios near you. Compare prices,
              amenities, and find your ideal workout space.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="max-w-4xl mx-auto mb-8"
          >
            <form className="relative" onSubmit={handleSearch}>
              <div className="flex flex-col md:flex-row bg-white rounded-2xl shadow-2xl overflow-hidden">
                <div className="flex-1 p-4">
                  <div className="flex items-center space-x-3">
                    <Search className="text-gray-400 text-xl" />
                    <input
                      placeholder="Search by gym name, city, or pin code..."
                      className="flex-1 text-lg text-gray-900 placeholder-gray-400 bg-transparent border-none outline-none"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex">
                  <button
                    type="button"
                    className="px-6 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium transition-colors duration-300 flex items-center space-x-2 whitespace-nowrap"
                    onClick={() => {
                      setSelectedLocation("");
                      setSearchQuery("");
                    }}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Near Me</span>
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-300 hover:scale-105 whitespace-nowrap"
                  >
                    Search Gyms
                  </button>
                </div>
              </div>
            </form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="flex flex-wrap justify-center gap-3 items-center"
          >
            <span className="text-gray-400 mr-4">Popular locations:</span>
            {["New York", "Los Angeles", "Chicago", "Houston", "Miami"].map(
              (city) => (
                <button
                  key={city}
                  className="px-4 py-2 bg-gray-800/50 text-white rounded-full hover:bg-red-600 transition-all duration-300 hover:scale-105 backdrop-blur-sm whitespace-nowrap"
                  onClick={() => handleLocationClick(city)}
                >
                  {city}
                </button>
              )
            )}
          </motion.div>

          {/* Register Gym CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="mt-12 mb-8"
          >
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6 max-w-2xl mx-auto">
              <div className="text-center">
                <h3
                  className="text-xl font-black text-white mb-2"
                  style={{ fontFamily: "Rajdhani, sans-serif" }}
                >
                  Own a Gym or Fitness Center?
                </h3>
                <p className="text-gray-400 mb-4">
                  Join our platform and connect with thousands of fitness
                  enthusiasts in your area.
                </p>
                <Link href="/gym/register">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-300 shadow-lg"
                  >
                    Register Your Gym
                  </motion.button>
                </Link>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.7 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-16"
          >
            <div className="text-center">
              <div
                className="text-3xl font-black text-white mb-2"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                1,200+
              </div>
              <div className="text-gray-400">Gyms Listed</div>
            </div>
            <div className="text-center">
              <div
                className="text-3xl font-black text-white mb-2"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                50,000+
              </div>
              <div className="text-gray-400">Active Members</div>
            </div>
            <div className="text-center">
              <div
                className="text-3xl font-black text-white mb-2"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                250+
              </div>
              <div className="text-gray-400">Cities Covered</div>
            </div>
            <div className="text-center">
              <div
                className="text-3xl font-black text-white mb-2"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                4.8★
              </div>
              <div className="text-gray-400">Average Rating</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Filters Section */}
      <div className="container mx-auto px-6 py-8">
        <div className="sticky top-16 z-40 bg-gray-800 border-b border-gray-700 py-4 px-4 rounded-lg">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Location Filter */}
              <div className="relative dropdown-container">
                <button
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors duration-300 whitespace-nowrap ${
                    selectedLocation
                      ? "bg-red-600 text-white"
                      : "bg-gray-700 text-white hover:bg-gray-600"
                  }`}
                  onClick={() => setShowLocationDropdown(!showLocationDropdown)}
                >
                  <MapPin className="w-4 h-4" />
                  <span>{selectedLocation || "Location"}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showLocationDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                    <div className="p-2">
                      <button
                        className="w-full text-left px-3 py-2 text-gray-300 hover:bg-gray-700 rounded-md transition-colors duration-200"
                        onClick={() => {
                          setSelectedLocation("");
                          setShowLocationDropdown(false);
                        }}
                      >
                        All Locations
                      </button>
                      {locations.map((location) => (
                        <button
                          key={location}
                          className="w-full text-left px-3 py-2 text-gray-300 hover:bg-gray-700 rounded-md transition-colors duration-200"
                          onClick={() => {
                            setSelectedLocation(location);
                            setShowLocationDropdown(false);
                          }}
                        >
                          {location}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Amenities Filter */}
              <div className="relative dropdown-container">
                <button
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors duration-300 whitespace-nowrap ${
                    selectedAmenities.length > 0
                      ? "bg-red-600 text-white"
                      : "bg-gray-700 text-white hover:bg-gray-600"
                  }`}
                  onClick={() =>
                    setShowAmenitiesDropdown(!showAmenitiesDropdown)
                  }
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>
                    Amenities{" "}
                    {selectedAmenities.length > 0 &&
                      `(${selectedAmenities.length})`}
                  </span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showAmenitiesDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                    <div className="p-2 max-h-64 overflow-y-auto">
                      <div className="mb-2 pb-2 border-b border-gray-700">
                        <button
                          className="text-sm text-red-400 hover:text-red-300 transition-colors duration-200"
                          onClick={() => setSelectedAmenities([])}
                        >
                          Clear All
                        </button>
                      </div>
                      {amenities.map((amenity) => (
                        <label
                          key={amenity}
                          className="flex items-center px-3 py-2 text-gray-300 hover:bg-gray-700 rounded-md cursor-pointer transition-colors duration-200"
                        >
                          <input
                            type="checkbox"
                            checked={selectedAmenities.includes(amenity)}
                            onChange={() => toggleAmenity(amenity)}
                            className="mr-3 w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                          />
                          {amenity}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3 px-4 py-2 bg-gray-700 text-white rounded-lg">
                <DollarSign className="w-4 h-4" />
                <span className="whitespace-nowrap">$</span>
                <input
                  min="0"
                  max="200"
                  className="w-16 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  type="range"
                  value={priceRange[0]}
                  onChange={(e) =>
                    setPriceRange([parseInt(e.target.value), priceRange[1] ?? 200])
                  }
                />
                <span className="text-sm">-</span>
                <input
                  min="0"
                  max="200"
                  className="w-16 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  type="range"
                  value={priceRange[1]}
                  onChange={(e) =>
                    setPriceRange([priceRange[0] ?? 0, parseInt(e.target.value)])
                  }
                />
                <span className="text-sm whitespace-nowrap">
                  ${priceRange[0]} - ${priceRange[1]}
                </span>
              </div>

              {/* Sort Filter */}
              <div className="relative dropdown-container">
                <button
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors duration-300 whitespace-nowrap"
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                >
                  <span>
                    Sort: {sortBy.charAt(0).toUpperCase() + sortBy.slice(1)}
                  </span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showSortDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-40 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                    <div className="p-2">
                      {[
                        { value: "distance", label: "Distance" },
                        { value: "price", label: "Price" },
                        { value: "rating", label: "Rating" },
                      ].map((option) => (
                        <button
                          key={option.value}
                          className={`w-full text-left px-3 py-2 rounded-md transition-colors duration-200 ${
                            sortBy === option.value
                              ? "bg-red-600 text-white"
                              : "text-gray-300 hover:bg-gray-700"
                          }`}
                          onClick={() => {
                            setSortBy(
                              option.value as "distance" | "price" | "rating"
                            );
                            setShowSortDropdown(false);
                          }}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-gray-400 text-sm whitespace-nowrap">
                {filteredGyms.length} gym{filteredGyms.length !== 1 ? "s" : ""}{" "}
                found
              </span>
              <div className="flex bg-gray-700 rounded-lg p-1">
                <button
                  className={`px-3 py-1 rounded-md transition-all duration-300 flex items-center space-x-1 whitespace-nowrap ${
                    view === "grid"
                      ? "bg-red-600 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                  onClick={() => setView("grid")}
                >
                  <Grid2x2 className="w-4 h-4" />
                  <span>Grid</span>
                </button>
                <button
                  className={`px-3 py-1 rounded-md transition-all duration-300 flex items-center space-x-1 whitespace-nowrap ${
                    view === "map"
                      ? "bg-red-600 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                  onClick={() => setView("map")}
                >
                  <MapIcon className="w-4 h-4" />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Area - Grid or Map View */}
        <div className="mt-8">
          {view === "grid" ? (
            // Grid View
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {filteredGyms.map((gym, index) => (
                <motion.div
                  key={gym.id}
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  transition={{ delay: index * 0.1 }}
                  className="bg-gray-800 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300 group border border-gray-700"
                >
                  <div className="relative h-48 overflow-hidden">
                    <Image
                      alt={gym.name}
                      className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-500"
                      src={gym.image}
                      width={400}
                      height={300}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent" />
                    <div className="absolute top-4 left-4 bg-red-600/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-semibold">
                      {gym.distance}
                    </div>
                    <div className="absolute top-4 right-4 bg-gray-900/80 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span>{gym.rating}</span>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="mb-4">
                      <h3
                        className="text-xl font-black text-white mb-2"
                        style={{ fontFamily: "Rajdhani, sans-serif" }}
                      >
                        {gym.name}
                      </h3>
                      <p className="text-gray-400 text-sm flex items-center space-x-1">
                        <MapPin className="w-4 h-4 text-red-400" />
                        <span>{gym.address}</span>
                      </p>
                    </div>

                    <div className="mb-4">
                      <div className="flex flex-wrap gap-2">
                        {(gym.amenities ?? []).map((amenity, idx) => (
                          <div
                            key={idx}
                            className="flex items-center space-x-1 bg-gray-700 px-3 py-1 rounded-full text-xs text-gray-300"
                          >
                            <span>{amenity}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div
                          className="text-2xl font-black text-white"
                          style={{ fontFamily: "Rajdhani, sans-serif" }}
                        >
                          ${gym.price}
                          <span className="text-sm text-gray-400 font-normal">
                            /month
                          </span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Starting from
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors duration-300 text-sm whitespace-nowrap">
                          View Details
                        </button>
                        <button className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-300 hover:scale-105 text-sm whitespace-nowrap">
                          Join Now
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            // Map View
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="grid lg:grid-cols-3 gap-8 h-[600px]"
            >
              {/* Gym List Sidebar */}
              <div className="lg:col-span-1 space-y-4 overflow-y-auto bg-gray-800 rounded-2xl p-6 border border-gray-700">
                <h3
                  className="text-lg font-bold text-white mb-4"
                  style={{ fontFamily: "Rajdhani, sans-serif" }}
                >
                  Gyms Near You
                </h3>
                {filteredGyms.map((gym) => (
                  <div
                    key={gym.id}
                    className="p-4 rounded-xl cursor-pointer transition-all duration-300 border bg-gray-700 border-gray-600 hover:bg-gray-600"
                  >
                    <div className="flex items-center space-x-4">
                      <Image
                        alt={gym.name}
                        className="w-16 h-16 object-cover rounded-lg"
                        src={gym.image}
                        width={64}
                        height={64}
                      />
                      <div className="flex-1 min-w-0">
                        <h4
                          className="font-semibold text-white truncate"
                          style={{ fontFamily: "Rajdhani, sans-serif" }}
                        >
                          {gym.name}
                        </h4>
                        <p className="text-gray-400 text-sm truncate">
                          {gym.address}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center space-x-3 text-sm">
                            <span className="text-red-400 font-semibold">
                              ${gym.price}/mo
                            </span>
                            <span className="flex items-center space-x-1 text-gray-300">
                              <Star className="w-3 h-3 text-yellow-400 fill-current" />
                              <span>{gym.rating}</span>
                            </span>
                          </div>
                          <span className="text-gray-400 text-xs">
                            {gym.distance.replace(" away", "")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Map Area */}
              <div className="lg:col-span-2 relative bg-gray-800 rounded-2xl overflow-hidden border border-gray-700">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d193595.15830921833!2d-74.11976393946229!3d40.69766374865957!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c24fa5d33f083b%3A0xc80b8f06e177fe62!2sNew%20York%2C%20NY%2C%20USA!5e0!3m2!1sen!2sus!4v1635959064716!5m2!1sen!2sus"
                  width="100%"
                  height="100%"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="absolute inset-0"
                  style={{ border: 0 }}
                />
                {/* Map Controls */}
                <div className="absolute top-4 right-4 flex flex-col space-y-2">
                  <button className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm text-white rounded-lg hover:bg-gray-700 transition-colors duration-300 flex items-center justify-center">
                    <span className="text-lg font-bold">+</span>
                  </button>
                  <button className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm text-white rounded-lg hover:bg-gray-700 transition-colors duration-300 flex items-center justify-center">
                    <span className="text-lg font-bold">−</span>
                  </button>
                  <button className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm text-white rounded-lg hover:bg-gray-700 transition-colors duration-300 flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
