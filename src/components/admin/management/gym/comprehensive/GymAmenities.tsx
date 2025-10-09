/**
 * Responsive + polished GymAmenities
 * - Sticky tools row on small screens
 * - Metric pills (better contrast + spacing)
 * - Denser, readable amenity cards
 * - Smooth hover + focus states, a11y labels
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { calculateSectionCompletion } from "@/lib/gym-completion-utils";
import {
    cardVariants,
    staggerContainer,
    staggerItem,
} from "@/lib/motion-config";
import { api } from "@/trpc";
import { motion } from "framer-motion";
import {
    CheckCircle,
    Dumbbell,
    Edit3,
    MoreVertical,
    Plus,
    Search,
    Settings,
    SlidersHorizontal,
    Tag,
    Trash2,
    Users,
    XCircle,
    Zap,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import SectionCompletionIndicator from "./SectionCompletionIndicator";
import { GymAmenity } from "./types";

interface GymAmenitiesProps {
  gymId: string;
  showCompletionIndicator?: boolean;
}

type AmenityCategory = "Equipment" | "Facilities" | "Services" | "Convenience";

interface AmenityFormData {
  name: string;
  category: AmenityCategory;
  isAvailable: boolean;
}

const CATEGORY_ICONS = {
  Equipment: Dumbbell,
  Facilities: Settings,
  Services: Users,
  Convenience: Zap,
};

const CATEGORY_COLORS = {
  Equipment: "text-blue-400 bg-blue-500/10 ring-1 ring-inset ring-blue-500/20",
  Facilities:
    "text-green-400 bg-green-500/10 ring-1 ring-inset ring-green-500/20",
  Services:
    "text-purple-400 bg-purple-500/10 ring-1 ring-inset ring-purple-500/20",
  Convenience:
    "text-orange-400 bg-orange-500/10 ring-1 ring-inset ring-orange-500/20",
};

const DEFAULT_AMENITIES: Omit<GymAmenity, "id">[] = [
  {
    name: "Cardio Equipment",
    category: "Equipment",
    isAvailable: true,
  },
  {
    name: "Free Weights",
    category: "Equipment",
    isAvailable: true,
  },
  {
    name: "Strength Machines",
    category: "Equipment",
    isAvailable: true,
  },
  {
    name: "Locker Rooms",
    category: "Facilities",
    isAvailable: true,
  },
  {
    name: "Showers",
    category: "Facilities",
    isAvailable: true,
  },
  {
    name: "Sauna",
    category: "Facilities",
    isAvailable: true,
  },
  {
    name: "Personal Training",
    category: "Services",
    isAvailable: true,
  },
  {
    name: "Group Classes",
    category: "Services",
    isAvailable: true,
  },
  {
    name: "Parking",
    category: "Convenience",
    isAvailable: true,
  },
  {
    name: "WiFi",
    category: "Convenience",
    isAvailable: true,
  },
];

const MetricPill = ({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "success" | "danger" | "info";
}) => {
  const tones: Record<string, string> = {
    default:
      "bg-muted/40 text-foreground ring-1 ring-inset ring-white/5 dark:ring-white/10",
    success:
      "bg-emerald-500/10 text-emerald-400 ring-1 ring-inset ring-emerald-500/20",
    danger: "bg-rose-500/10 text-rose-400 ring-1 ring-inset ring-rose-500/20",
    info: "bg-sky-500/10 text-sky-400 ring-1 ring-inset ring-sky-500/20",
  };
  return (
    <div className={`rounded-xl px-3 py-2 ${tones[tone]} `}>
      <div className="text-lg font-bold leading-5">{value}</div>
      <div className="text-xs opacity-80">{label}</div>
    </div>
  );
};

const Chip = ({
  icon: Icon,
  children,
}: {
  icon?: React.ComponentType<any>;
  children: React.ReactNode;
}) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-gray-800/55 px-2.5 py-1 text-xs text-gray-300 ring-1 ring-inset ring-white/5">
    {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
    {children}
  </span>
);

const StatusBadge = ({ available }: { available: boolean }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
      available
        ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/25"
        : "bg-rose-500/15 text-rose-300 ring-rose-500/25"
    }`}
  >
    {available ? "Available" : "Unavailable"}
  </span>
);

const GymAmenities: React.FC<GymAmenitiesProps> = ({ gymId, showCompletionIndicator = false }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    AmenityCategory | "All"
  >("All");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingAmenity, setEditingAmenity] = useState<GymAmenity | null>(null);
  const [formData, setFormData] = useState<AmenityFormData>({
    name: "",
    category: "Equipment",
    isAvailable: true,
  });

  const {
    data: gymData,
    isLoading,
    refetch,
  } = api.gym.byId.getGymById.useQuery({ id: gymId }, { enabled: !!gymId });

  const gym = gymData?.data;
  
  // Calculate completion status for this section
  const completionData = gym ? calculateSectionCompletion(gym, 'Amenities') : null;

  // Initialize amenities from gym data or use defaults
  const [amenities, setAmenities] = useState<GymAmenity[]>([]);

  // Update amenities when gym data loads
  React.useEffect(() => {
    if (gymData?.data?.amenities && Array.isArray(gymData.data.amenities)) {
      // Handle both old format (strings) and new format (objects)
      const convertedAmenities: GymAmenity[] = gymData.data.amenities.map(
        (amenity: any, index: number) => {
          if (typeof amenity === "string") {
            // Old format: simple string amenities
            const defaultAmenity = DEFAULT_AMENITIES.find(
              (da) => da.name.toLowerCase() === amenity.toLowerCase()
            );
            return {
              id: `amenity-${index}`,
              name: amenity,
              category: defaultAmenity?.category || ("Equipment" as const),
              isAvailable: defaultAmenity?.isAvailable ?? true,
            };
          } else {
            // New format: simplified amenity objects
            return {
              id: `amenity-${index}`,
              name: amenity.name,
              category: amenity.category || ("Equipment" as const),
              isAvailable: amenity.isAvailable ?? true,
            };
          }
        }
      );
      setAmenities(convertedAmenities);
    } else if (
      gymData?.data &&
      (!gymData.data.amenities || gymData.data.amenities.length === 0)
    ) {
      // If gym exists but has no amenities, start with empty array
      setAmenities([]);
    } else {
      // Use default amenities if no gym data yet
      setAmenities(
        DEFAULT_AMENITIES.map((a, i) => ({ ...a, id: `amenity-${i}` }))
      );
    }
  }, [gymData]);

  const filteredAmenities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return amenities.filter((a) => {
      const matchesQ = !q || a.name.toLowerCase().includes(q);
      const matchesCat =
        selectedCategory === "All" || a.category === selectedCategory;
      return matchesQ && matchesCat;
    });
  }, [amenities, searchTerm, selectedCategory]);

  const grouped = useMemo(() => {
    return filteredAmenities.reduce((acc, a) => {
      (acc[a.category] ??= []).push(a);
      return acc;
    }, {} as Record<AmenityCategory, GymAmenity[]>);
  }, [filteredAmenities]);

  const stats = useMemo(() => {
    const total = amenities.length;
    const available = amenities.filter((a) => a.isAvailable).length;
    const unavailable = total - available;
    const categories = new Set(amenities.map((a) => a.category)).size;
    return { total, available, unavailable, categories };
  }, [amenities]);

  const updateGymMutation = api.gym.update.updateGym.useMutation({
    onSuccess: () => {
      toast.success("Amenities updated successfully");
      refetch(); // Refetch gym data to stay in sync
    },
    onError: (error) => {
      toast.error("Failed to update amenities: " + error.message);
    },
  });

  const updateAmenitiesInDB = async (newAmenities: GymAmenity[]) => {
    // Convert GymAmenity objects to a simplified format for database storage
    const amenityData = newAmenities
      .map((a) => ({
        name: a.name,
        category: a.category,
        isAvailable: a.isAvailable,
      }))
      .filter((amenity) => amenity.name.trim() !== "");

    try {
      await updateGymMutation.mutateAsync({
        id: gymId,
        amenities: amenityData,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to update amenities:", error);
      // Revert local state on error
      if (gymData?.data?.amenities) {
        const revertedAmenities: GymAmenity[] = gymData.data.amenities.map(
          (amenity: any, index: number) => {
            // Handle both old format (strings) and new format (objects)
            if (typeof amenity === "string") {
              const defaultAmenity = DEFAULT_AMENITIES.find(
                (da) => da.name.toLowerCase() === amenity.toLowerCase()
              );
              return {
                id: `amenity-${index}`,
                name: amenity,
                category: defaultAmenity?.category || ("Equipment" as const),
                isAvailable: defaultAmenity?.isAvailable ?? true,
              };
            } else {
              return {
                id: `amenity-${index}`,
                name: amenity.name,
                category: amenity.category || ("Equipment" as const),
                isAvailable: amenity.isAvailable ?? true,
              };
            }
          }
        );
        setAmenities(revertedAmenities);
      }
      throw error; // Re-throw to let the mutation handle the error toast
    }
  };

  const handleAddAmenity = async () => {
    if (!formData.name.trim()) return;

    // Check for duplicate names
    const existingAmenity = amenities.find(
      (a) => a.name.toLowerCase().trim() === formData.name.toLowerCase().trim()
    );

    if (existingAmenity) {
      toast.error("An amenity with this name already exists");
      return;
    }

    const newAmenities = [
      ...amenities,
      { id: `amenity-${Date.now()}`, ...formData },
    ];

    setAmenities(newAmenities);
    setIsAddDialogOpen(false);
    setFormData({
      name: "",
      category: "Equipment",
      isAvailable: true,
    });

    await updateAmenitiesInDB(newAmenities);
  };

  const handleEditAmenity = (a: GymAmenity) => {
    setEditingAmenity(a);
    setFormData({
      name: a.name,
      category: a.category,
      isAvailable: a.isAvailable,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingAmenity) return;

    // Check for duplicate names (excluding the current amenity being edited)
    const existingAmenity = amenities.find(
      (a) =>
        a.id !== editingAmenity.id &&
        a.name.toLowerCase().trim() === formData.name.toLowerCase().trim()
    );

    if (existingAmenity) {
      toast.error("An amenity with this name already exists");
      return;
    }

    const newAmenities = amenities.map((a) =>
      a.id === editingAmenity.id ? { ...a, ...formData } : a
    );

    setAmenities(newAmenities);
    setIsEditDialogOpen(false);
    setEditingAmenity(null);

    await updateAmenitiesInDB(newAmenities);
  };

  const handleDeleteAmenity = async (id: string) => {
    const newAmenities = amenities.filter((a) => a.id !== id);
    setAmenities(newAmenities);
    await updateAmenitiesInDB(newAmenities);
    toast.success("Amenity deleted");
  };

  const toggleAvailability = async (id: string) => {
    const newAmenities = amenities.map((a) =>
      a.id === id ? { ...a, isAvailable: !a.isAvailable } : a
    );
    setAmenities(newAmenities);
    await updateAmenitiesInDB(newAmenities);
  };

  if (isLoading) {
    return (
      <Card className="bg-gray-900">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      <Card className="bg-gray-900/60 backdrop-blur-xl border border-gray-800/60 rounded-2xl">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl sm:text-2xl">
              <Dumbbell className="h-5 w-5" />
              Amenities & Facilities
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage gym equipment, facilities, and services
            </p>
            {showCompletionIndicator && completionData && (
              <div className="mt-2">
                <SectionCompletionIndicator
                  sectionName="Amenities"
                  isCompleted={completionData.isCompleted}
                  completionPercentage={completionData.completionPercentage}
                  priority="medium"
                  size="sm"
                />
              </div>
            )}
          </div>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="whitespace-nowrap">
                <Plus className="mr-2 h-4 w-4" />
                Add Amenity
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Amenity</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Enter amenity name"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(val: AmenityCategory) =>
                        setFormData((p) => ({ ...p, category: val }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Equipment">Equipment</SelectItem>
                        <SelectItem value="Facilities">Facilities</SelectItem>
                        <SelectItem value="Services">Services</SelectItem>
                        <SelectItem value="Convenience">Convenience</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-3 pt-6 sm:pt-7">
                    <Switch
                      id="available"
                      checked={formData.isAvailable}
                      onCheckedChange={(checked) =>
                        setFormData((p) => ({ ...p, isAvailable: checked }))
                      }
                    />
                    <Label htmlFor="available">Available</Label>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsAddDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAddAmenity}
                    disabled={!formData.name || updateGymMutation.isPending}
                  >
                    {updateGymMutation.isPending ? "Adding..." : "Add Amenity"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricPill label="Total Amenities" value={stats.total} />
            <MetricPill
              label="Available"
              value={stats.available}
              tone="success"
            />
            <MetricPill
              label="Unavailable"
              value={stats.unavailable}
              tone="danger"
            />
            <MetricPill
              label="Categories"
              value={stats.categories}
              tone="info"
            />
          </div>

          {/* Tools (sticky on mobile for long lists) */}
          <div className="sticky top-0 z-[1] -mx-4 -mt-2 bg-gray-900/80 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-gray-900/60 rounded-t-2xl">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search amenities"
                  placeholder="Search amenities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Select
                  value={selectedCategory}
                  onValueChange={(val: AmenityCategory | "All") =>
                    setSelectedCategory(val)
                  }
                >
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Facilities">Facilities</SelectItem>
                    <SelectItem value="Services">Services</SelectItem>
                    <SelectItem value="Convenience">Convenience</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" className="gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </Button>
              </div>
            </div>
          </div>

          {/* Groups */}
          {Object.keys(grouped).length ? (
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="space-y-10"
            >
              {(
                Object.entries(grouped) as [AmenityCategory, GymAmenity[]][]
              ).map(([category, items]) => {
                const Icon = CATEGORY_ICONS[category];
                const color = CATEGORY_COLORS[category];

                return (
                  <section key={category} className="space-y-4">
                    {/* Section header */}
                    <header className="flex items-center gap-2">
                      <span className={`rounded-lg p-2 ${color}`} aria-hidden>
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-lg font-semibold">{category}</h3>
                      <Badge variant="outline">{items.length}</Badge>
                    </header>

                    {/* Auto-fitting grid – no cramped last row */}
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
                      {items.map((a) => (
                        <motion.div
                          key={a.id}
                          variants={staggerItem}
                          className="group rounded-2xl bg-gray-900/50 p-5 ring-1 ring-inset ring-white/5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gray-900/70 hover:ring-white/10"
                        >
                          {/* Title row */}
                          <div className="mb-2 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="truncate text-base font-semibold">
                                  {a.name}
                                </h4>
                                {a.isAvailable ? (
                                  <i className="ri-check-line text-emerald-400 text-sm" />
                                ) : (
                                  <i className="ri-close-line text-rose-400 text-sm" />
                                )}
                              </div>
                            </div>

                            {/* Menu */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 shrink-0 text-gray-300 hover:text-white"
                                  aria-label={`Actions for ${a.name}`}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleEditAmenity(a)}
                                >
                                  <Edit3 className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => toggleAvailability(a.id)}
                                  disabled={updateGymMutation.isPending}
                                >
                                  {a.isAvailable ? (
                                    <>
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Mark Unavailable
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      Mark Available
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteAmenity(a.id)}
                                  disabled={updateGymMutation.isPending}
                                  className="text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          {/* Chips */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Chip icon={Tag}>{category}</Chip>
                          </div>

                          {/* Footer badge */}
                          <div className="mt-4">
                            <StatusBadge available={a.isAvailable} />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </motion.div>
          ) : (
            <div className="py-16 text-center">
              <Dumbbell className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="mb-1 text-lg font-semibold">No amenities found</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                {searchTerm || selectedCategory !== "All"
                  ? "Try adjusting your search or category filter."
                  : "Add amenities to showcase your gym’s facilities."}
              </p>
              {!searchTerm && selectedCategory === "All" && (
                <div className="flex gap-2">
                  <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add First Amenity
                  </Button>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const defaultAmenities = DEFAULT_AMENITIES.map(
                        (a, i) => ({ ...a, id: `amenity-${i}` })
                      );
                      setAmenities(defaultAmenities);
                      await updateAmenitiesInDB(defaultAmenities);
                    }}
                    disabled={updateGymMutation.isPending}
                  >
                    Load Default Amenities
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Amenity</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="Amenity name"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val: AmenityCategory) =>
                    setFormData((p) => ({ ...p, category: val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Facilities">Facilities</SelectItem>
                    <SelectItem value="Services">Services</SelectItem>
                    <SelectItem value="Convenience">Convenience</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3 pt-6 sm:pt-7">
                <Switch
                  id="edit-available"
                  checked={formData.isAvailable}
                  onCheckedChange={(checked) =>
                    setFormData((p) => ({ ...p, isAvailable: checked }))
                  }
                />
                <Label htmlFor="edit-available">Available</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={!formData.name || updateGymMutation.isPending}
              >
                {updateGymMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default GymAmenities;
