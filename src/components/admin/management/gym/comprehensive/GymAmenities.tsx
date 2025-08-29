/**
 * Gym amenities component
 * Create categorized amenity display (Equipment, Facilities, Services, Convenience)
 * Implement availability status management and descriptions
 * Add amenity editing and category management features
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '@/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { 
  Dumbbell, 
  Plus, 
  Edit3, 
  Trash2, 
  Search,
  CheckCircle,
  XCircle,
  MoreVertical,
  Settings,
  Wrench,
  Coffee,
  Car,
  Wifi,
  Heart,
  Shield,
  Users,
  Zap
} from 'lucide-react';
import { cardVariants, fadeVariants, staggerContainer, staggerItem } from '@/lib/motion-config';
import { GymAmenity } from './types';

interface GymAmenitiesProps {
  gymId: string;
}

type AmenityCategory = 'Equipment' | 'Facilities' | 'Services' | 'Convenience';

interface AmenityFormData {
  name: string;
  category: AmenityCategory;
  description: string;
  isAvailable: boolean;
  quantity?: number;
  location?: string;
}

const CATEGORY_ICONS = {
  Equipment: Dumbbell,
  Facilities: Settings,
  Services: Users,
  Convenience: Zap,
};

const CATEGORY_COLORS = {
  Equipment: 'text-blue-500 bg-blue-500/10',
  Facilities: 'text-green-500 bg-green-500/10',
  Services: 'text-purple-500 bg-purple-500/10',
  Convenience: 'text-orange-500 bg-orange-500/10',
};

const DEFAULT_AMENITIES: Omit<GymAmenity, 'id'>[] = [
  { name: 'Cardio Equipment', category: 'Equipment', description: 'Treadmills, ellipticals, bikes', isAvailable: true, quantity: 20, location: 'Main Floor' },
  { name: 'Free Weights', category: 'Equipment', description: 'Dumbbells, barbells, plates', isAvailable: true, quantity: 50, location: 'Weight Room' },
  { name: 'Strength Machines', category: 'Equipment', description: 'Cable machines, leg press, etc.', isAvailable: true, quantity: 15, location: 'Machine Area' },
  { name: 'Locker Rooms', category: 'Facilities', description: 'Secure lockers with changing areas', isAvailable: true, location: 'Ground Floor' },
  { name: 'Showers', category: 'Facilities', description: 'Hot water showers with amenities', isAvailable: true, quantity: 8, location: 'Locker Rooms' },
  { name: 'Sauna', category: 'Facilities', description: 'Dry sauna for relaxation', isAvailable: true, location: 'Spa Area' },
  { name: 'Personal Training', category: 'Services', description: 'One-on-one fitness coaching', isAvailable: true, location: 'Training Room' },
  { name: 'Group Classes', category: 'Services', description: 'Yoga, Pilates, HIIT classes', isAvailable: true, location: 'Studio' },
  { name: 'Parking', category: 'Convenience', description: 'Free parking for members', isAvailable: true, quantity: 100, location: 'Outside' },
  { name: 'WiFi', category: 'Convenience', description: 'High-speed internet access', isAvailable: true, location: 'Throughout' },
];

const GymAmenities: React.FC<GymAmenitiesProps> = ({ gymId }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AmenityCategory | 'All'>('All');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingAmenity, setEditingAmenity] = useState<GymAmenity | null>(null);
  const [formData, setFormData] = useState<AmenityFormData>({
    name: '',
    category: 'Equipment',
    description: '',
    isAvailable: true,
    quantity: undefined,
    location: '',
  });

  // Fetch gym data
  const { data: gymResponse, isLoading, refetch } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: !!gymId }
  );

  const gym = gymResponse?.data;
  
  // For now, we'll use mock data since the gym amenities structure needs to be enhanced
  // In a real implementation, this would come from the API
  const [amenities, setAmenities] = useState<GymAmenity[]>(
    DEFAULT_AMENITIES.map((amenity, index) => ({
      ...amenity,
      id: `amenity-${index}`,
    }))
  );

  const filteredAmenities = amenities.filter(amenity => {
    const matchesSearch = amenity.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         amenity.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || amenity.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedAmenities = filteredAmenities.reduce((acc, amenity) => {
    if (!acc[amenity.category]) {
      acc[amenity.category] = [];
    }
    acc[amenity.category].push(amenity);
    return acc;
  }, {} as Record<AmenityCategory, GymAmenity[]>);

  const handleAddAmenity = () => {
    const newAmenity: GymAmenity = {
      id: `amenity-${Date.now()}`,
      ...formData,
    };
    
    setAmenities(prev => [...prev, newAmenity]);
    setIsAddDialogOpen(false);
    setFormData({
      name: '',
      category: 'Equipment',
      description: '',
      isAvailable: true,
      quantity: undefined,
      location: '',
    });
    toast.success('Amenity added successfully');
  };

  const handleEditAmenity = (amenity: GymAmenity) => {
    setEditingAmenity(amenity);
    setFormData({
      name: amenity.name,
      category: amenity.category,
      description: amenity.description || '',
      isAvailable: amenity.isAvailable,
      quantity: amenity.quantity,
      location: amenity.location,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingAmenity) return;
    
    setAmenities(prev => prev.map(amenity => 
      amenity.id === editingAmenity.id 
        ? { ...amenity, ...formData }
        : amenity
    ));
    
    setIsEditDialogOpen(false);
    setEditingAmenity(null);
    toast.success('Amenity updated successfully');
  };

  const handleDeleteAmenity = (amenityId: string) => {
    setAmenities(prev => prev.filter(amenity => amenity.id !== amenityId));
    toast.success('Amenity deleted successfully');
  };

  const toggleAvailability = (amenityId: string) => {
    setAmenities(prev => prev.map(amenity => 
      amenity.id === amenityId 
        ? { ...amenity, isAvailable: !amenity.isAvailable }
        : amenity
    ));
    toast.success('Amenity availability updated');
  };

  const getAmenityStats = () => {
    const total = amenities.length;
    const available = amenities.filter(a => a.isAvailable).length;
    const byCategory = amenities.reduce((acc, amenity) => {
      acc[amenity.category] = (acc[amenity.category] || 0) + 1;
      return acc;
    }, {} as Record<AmenityCategory, number>);

    return { total, available, byCategory };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const stats = getAmenityStats();

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      <Card className="bg-gray-900">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5" />
              Amenities & Facilities
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Manage gym equipment, facilities, and services
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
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
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter amenity name"
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: AmenityCategory) => setFormData(prev => ({ ...prev, category: value }))}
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
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter description"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="quantity">Quantity (optional)</Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={formData.quantity || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value ? parseInt(e.target.value) : undefined }))}
                      placeholder="Enter quantity"
                    />
                  </div>
                  <div>
                    <Label htmlFor="location">Location (optional)</Label>
                    <Input
                      id="location"
                      value={formData.location || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="Enter location"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="available"
                    checked={formData.isAvailable}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isAvailable: checked }))}
                  />
                  <Label htmlFor="available">Available</Label>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddAmenity} disabled={!formData.name}>
                    Add Amenity
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-primary">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Total Amenities</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-green-500">{stats.available}</p>
              <p className="text-sm text-muted-foreground">Available</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-red-500">{stats.total - stats.available}</p>
              <p className="text-sm text-muted-foreground">Unavailable</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-blue-500">{Object.keys(stats.byCategory).length}</p>
              <p className="text-sm text-muted-foreground">Categories</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search amenities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={(value: AmenityCategory | 'All') => setSelectedCategory(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                <SelectItem value="Equipment">Equipment</SelectItem>
                <SelectItem value="Facilities">Facilities</SelectItem>
                <SelectItem value="Services">Services</SelectItem>
                <SelectItem value="Convenience">Convenience</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amenities by Category */}
          {Object.entries(groupedAmenities).length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="space-y-6"
            >
              {Object.entries(groupedAmenities).map(([category, categoryAmenities]) => {
                const CategoryIcon = CATEGORY_ICONS[category as AmenityCategory];
                const categoryColor = CATEGORY_COLORS[category as AmenityCategory];
                
                return (
                  <div key={category}>
                    <div className="flex items-center gap-2 mb-4">
                      <div className={`p-2 rounded-lg ${categoryColor}`}>
                        <CategoryIcon className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-semibold">{category}</h3>
                      <Badge variant="outline">{categoryAmenities.length}</Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {categoryAmenities.map((amenity) => (
                        <motion.div
                          key={amenity.id}
                          variants={staggerItem}
                          className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{amenity.name}</h4>
                              {amenity.isAvailable ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => handleEditAmenity(amenity)}>
                                  <Edit3 className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => toggleAvailability(amenity.id)}>
                                  {amenity.isAvailable ? (
                                    <>
                                      <XCircle className="h-4 w-4 mr-2" />
                                      Mark Unavailable
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle className="h-4 w-4 mr-2" />
                                      Mark Available
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDeleteAmenity(amenity.id)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                          
                          {amenity.description && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {amenity.description}
                            </p>
                          )}
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {amenity.quantity && (
                              <span>Qty: {amenity.quantity}</span>
                            )}
                            {amenity.location && (
                              <span>Location: {amenity.location}</span>
                            )}
                          </div>
                          
                          <Badge 
                            variant={amenity.isAvailable ? 'default' : 'secondary'}
                            className="mt-2"
                          >
                            {amenity.isAvailable ? 'Available' : 'Unavailable'}
                          </Badge>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <Dumbbell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No amenities found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || selectedCategory !== 'All' 
                  ? 'Try adjusting your search or filters'
                  : 'Add some amenities to showcase your gym facilities'
                }
              </p>
              {!searchTerm && selectedCategory === 'All' && (
                <Button onClick={() => setIsAddDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Amenity
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Amenity Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Amenity</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter amenity name"
              />
            </div>
            <div>
              <Label htmlFor="edit-category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value: AmenityCategory) => setFormData(prev => ({ ...prev, category: value }))}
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
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-quantity">Quantity (optional)</Label>
                <Input
                  id="edit-quantity"
                  type="number"
                  value={formData.quantity || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value ? parseInt(e.target.value) : undefined }))}
                  placeholder="Enter quantity"
                />
              </div>
              <div>
                <Label htmlFor="edit-location">Location (optional)</Label>
                <Input
                  id="edit-location"
                  value={formData.location || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="Enter location"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit-available"
                checked={formData.isAvailable}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isAvailable: checked }))}
              />
              <Label htmlFor="edit-available">Available</Label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit} disabled={!formData.name}>
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default GymAmenities;