"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dumbbell,
  HeartPulse,
  Weight,
  Bot,
  Activity,
  Medal,
  Building2,
  Lock,
  ShowerHead,
  Flame,
  Wind,
  Waves,
  Car,
  Wifi,
  CupSoda,
  Store,
  Shirt,
  UserCog,
  Users,
  Apple,
  HandHeart,
  Baby,
  Star,
  Plus,
  Check,
  Search,
  Tag,
  X,
} from "lucide-react";

interface AmenitiesStepProps {
  data: string[];
  onChange: (amenities: string[]) => void;
  errors?: { [key: string]: string };
}

/** Map legacy ids -> Lucide icon components */
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  // Equipment
  cardio: HeartPulse,
  weights: Weight,
  machines: Bot,
  functional: Activity,
  olympic: Medal,

  // Facilities
  lockers: Lock,
  showers: ShowerHead,
  sauna: Flame,
  steam: Wind,
  pool: Waves,

  // Services
  "personal-training": UserCog,
  "group-classes": Users,
  nutrition: Apple,
  massage: HandHeart,
  childcare: Baby,

  // Convenience
  parking: Car,
  wifi: Wifi,
  cafe: CupSoda,
  retail: Store,
  towels: Shirt,
};

const AmenityIcon = ({ id, className }: { id: string; className?: string }) => {
  const Cmp = ICONS[id as keyof typeof ICONS] ?? Star;
  return <Cmp className={className} />;
};

export default function AmenitiesStep({ data, onChange }: AmenitiesStepProps) {
  const [customAmenity, setCustomAmenity] = useState("");
  const [query, setQuery] = useState("");

  const amenityCategories = [
    {
      name: "Equipment",
      id: "equipment",
      icon: Dumbbell,
      items: [
        { id: "cardio", name: "Cardio Equipment" },
        { id: "weights", name: "Free Weights" },
        { id: "machines", name: "Strength Machines" },
        { id: "functional", name: "Functional Training" },
        { id: "olympic", name: "Olympic Lifting" },
      ],
    },
    {
      name: "Facilities",
      id: "facilities",
      icon: Building2,
      items: [
        { id: "lockers", name: "Lockers" },
        { id: "showers", name: "Showers" },
        { id: "sauna", name: "Sauna" },
        { id: "steam", name: "Steam Room" },
        { id: "pool", name: "Swimming Pool" },
      ],
    },
    {
      name: "Services",
      id: "services",
      icon: HandHeart,
      items: [
        { id: "personal-training", name: "Personal Training" },
        { id: "group-classes", name: "Group Classes" },
        { id: "nutrition", name: "Nutrition Counseling" },
        { id: "massage", name: "Massage Therapy" },
        { id: "childcare", name: "Childcare" },
      ],
    },
    {
      name: "Convenience",
      id: "convenience",
      icon: Star,
      items: [
        { id: "parking", name: "Parking" },
        { id: "wifi", name: "WiFi" },
        { id: "cafe", name: "Café / Smoothie Bar" },
        { id: "retail", name: "Retail Store" },
        { id: "towels", name: "Towel Service" },
      ],
    },
  ];

  const allKnownIds = useMemo(
    () => new Set(amenityCategories.flatMap((c) => c.items.map((i) => i.id))),
    []
  );

  const isCustomAmenity = (amenity: string) => !allKnownIds.has(amenity);

  const toggleAmenity = (amenityId: string) => {
    const next = data.includes(amenityId)
      ? data.filter((id) => id !== amenityId)
      : [...data, amenityId];
    onChange(next);
  };

  const addCustomAmenity = () => {
    const value = customAmenity.trim();
    if (value && !data.includes(value)) {
      onChange([...data, value]);
    }
    setCustomAmenity("");
  };

  const removeCustomAmenity = (amenity: string) => {
    onChange(data.filter((a) => a !== amenity));
  };

  const getAmenityName = (id: string) => {
    for (const category of amenityCategories) {
      const item = category.items.find((i) => i.id === id);
      if (item) return item.name;
    }
    return id;
  };

  /** Filter by global query */
  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return amenityCategories;
    return amenityCategories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (i) =>
            i.name.toLowerCase().includes(q) || i.id.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [query]);

  /** Category helpers */
  const categorySelectedCount = (
    catId: (typeof amenityCategories)[number]["id"]
  ) => {
    const cat = amenityCategories.find((c) => c.id === catId)!;
    return cat.items.reduce((acc, i) => acc + (data.includes(i.id) ? 1 : 0), 0);
  };

  const selectAllInCategory = (
    catId: (typeof amenityCategories)[number]["id"]
  ) => {
    const cat = amenityCategories.find((c) => c.id === catId)!;
    const ids = cat.items.map((i) => i.id);
    const next = Array.from(new Set([...data, ...ids]));
    onChange(next);
  };

  const clearAllInCategory = (
    catId: (typeof amenityCategories)[number]["id"]
  ) => {
    const cat = amenityCategories.find((c) => c.id === catId)!;
    const ids = new Set(cat.items.map((i) => i.id));
    onChange(data.filter((id) => !ids.has(id)));
  };

  /** Selected split for right panel */
  const selectedKnown = data.filter((id) => allKnownIds.has(id));
  const selectedCustom = data.filter((id) => !allKnownIds.has(id));

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-black text-white">
          Amenities & Features
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Select all amenities and services your gym offers
        </p>
      </div>

      {/* 2-pane layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT – Builder */}
        <section className="lg:col-span-2 space-y-6">
          {/* Search */}
          <div className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4">
            <label htmlFor="amenity-search" className="sr-only">
              Search amenities
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="amenity-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search amenities…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-gray-800/50 border border-gray-700 text-gray-200 placeholder:text-gray-400 outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/15"
              />
            </div>
          </div>

          {/* Categories */}
          {filteredCategories.map((category, categoryIndex) => {
            const CatIcon = category.icon;
            const selectedCount = categorySelectedCount(category.id);
            const totalCount = category.items.length;

            return (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: categoryIndex * 0.05 }}
                className="bg-gray-900/40 border border-gray-800 rounded-2xl p-5 space-y-4"
              >
                {/* Header + actions */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-red-500/15 flex items-center justify-center">
                      <CatIcon className="h-4 w-4 text-red-400" />
                    </div>
                    <div>
                      <div className="text-white font-bold">
                        {category.name}
                      </div>
                      <div className="text-xs text-gray-400">
                        {selectedCount}/{totalCount} selected
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selectAllInCategory(category.id)}
                      className="px-3 py-1.5 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 text-xs hover:bg-gray-700"
                      title="Select all in this category"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => clearAllInCategory(category.id)}
                      className="px-3 py-1.5 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 text-xs hover:bg-gray-700"
                      title="Clear all in this category"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {category.items.map((item, itemIndex) => {
                    const selected = data.includes(item.id);
                    return (
                      <motion.button
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                          delay: categoryIndex * 0.05 + itemIndex * 0.03,
                        }}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => toggleAmenity(item.id)}
                        className={[
                          "p-4 rounded-xl border text-left transition relative",
                          selected
                            ? "bg-red-500/15 border-red-500/40 text-red-300"
                            : "bg-gray-800/40 border-gray-700/50 text-gray-300 hover:border-red-500/30",
                        ].join(" ")}
                        aria-pressed={selected}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={[
                              "w-10 h-10 rounded-lg flex items-center justify-center transition",
                              selected ? "bg-red-500/25" : "bg-gray-700/50",
                            ].join(" ")}
                          >
                            <AmenityIcon id={item.id} className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <div className="font-medium">{item.name}</div>
                            {selected && (
                              <div className="text-[11px] opacity-80 flex items-center gap-1 mt-1">
                                <Check className="h-3.5 w-3.5" />
                                Selected
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}

          {/* Custom amenities */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.1 }}
            className="bg-gray-900/40 border border-gray-800 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 flex items-center justify-center">
                <Plus className="h-4 w-4 text-purple-400" />
              </div>
              <div className="text-white font-bold">Custom Amenities</div>
            </div>

            <div className="flex gap-3">
              <label htmlFor="custom-amenity" className="sr-only">
                Custom amenity
              </label>
              <input
                id="custom-amenity"
                type="text"
                value={customAmenity}
                onChange={(e) => setCustomAmenity(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addCustomAmenity()}
                placeholder="Add custom amenity…"
                className="flex-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-400 outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/15"
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={addCustomAmenity}
                disabled={!customAmenity.trim()}
                className={[
                  "px-4 py-3 rounded-xl font-medium transition whitespace-nowrap",
                  customAmenity.trim()
                    ? "bg-purple-500 hover:bg-purple-600 text-white"
                    : "bg-gray-700 text-gray-500 cursor-not-allowed",
                ].join(" ")}
              >
                <Plus className="h-4 w-4 inline -mt-0.5 mr-1" />
                Add
              </motion.button>
            </div>

            <AnimatePresence>
              {selectedCustom.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap gap-2"
                >
                  {selectedCustom.map((amenity) => (
                    <motion.span
                      key={amenity}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-purple-500/15 border border-purple-500/30 rounded-lg text-purple-300 text-sm"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {amenity}
                      <button
                        type="button"
                        onClick={() => removeCustomAmenity(amenity)}
                        className="text-purple-300/80 hover:text-red-400 ml-1"
                        aria-label={`Remove ${amenity}`}
                        title="Remove"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </motion.span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </section>

        {/* RIGHT – Selected summary (sticky) */}
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-6 space-y-4">
            <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                  <Star className="h-4 w-4 text-red-400" />
                  Selected Amenities
                </h3>
                <span className="text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300">
                  {data.length}
                </span>
              </div>

              {data.length === 0 ? (
                <div className="text-center py-8">
                  <Search className="h-6 w-6 text-gray-500 mx-auto mb-3" />
                  <div className="text-gray-400 text-sm">
                    Nothing selected yet. Choose amenities on the left.
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-auto pr-1 custom-scroll">
                  {selectedKnown.map((amenity) => (
                    <div
                      key={amenity}
                      className="flex items-center gap-3 p-3 rounded-lg border border-gray-800 bg-gray-900/40"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center">
                        <AmenityIcon
                          id={amenity}
                          className="h-4 w-4 text-red-300"
                        />
                      </div>
                      <span className="text-gray-200 text-sm flex-1">
                        {getAmenityName(amenity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className="text-gray-400 hover:text-red-400"
                        aria-label={`Remove ${getAmenityName(amenity)}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}

                  {selectedCustom.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs text-gray-400 mb-2">Custom</div>
                      {selectedCustom.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-center gap-3 p-3 rounded-lg border border-gray-800 bg-gray-900/40"
                        >
                          <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center">
                            <Tag className="h-4 w-4 text-purple-300" />
                          </div>
                          <span className="text-gray-200 text-sm flex-1">
                            {amenity}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCustomAmenity(amenity)}
                            className="text-gray-400 hover:text-red-400"
                            aria-label={`Remove ${amenity}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick actions */}
            {data.length > 0 && (
              <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4">
                <div className="text-xs text-gray-400 mb-2">Quick actions</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChange([])}
                    className="px-3 py-1.5 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 text-xs hover:bg-gray-700"
                  >
                    Clear all
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
