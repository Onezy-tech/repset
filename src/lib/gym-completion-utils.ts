/**
 * Gym Profile Completion Utilities
 * 
 * Helper functions to calculate completion status and progress for different
 * sections of a gym profile.
 */

interface GymData {
  name?: string;
  description?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  timezone?: string;
  workingHours?: any;
  amenities?: string[];
  logoUrl?: string;
  coverImageUrl?: string;
  images?: any[];
}

export interface SectionCompletion {
  isCompleted: boolean;
  completionPercentage: number;
  missingFields: string[];
  recommendations: string[];
}

/**
 * Calculate completion status for basic gym information
 */
export function calculateBasicInfoCompletion(gym: GymData): SectionCompletion {
  const requiredFields = [
    { key: 'name', label: 'Gym Name' },
    { key: 'address', label: 'Address' },
    { key: 'phone', label: 'Phone Number' },
    { key: 'email', label: 'Email Address' },
  ];

  const optionalFields = [
    { key: 'description', label: 'Description', minLength: 50 },
    { key: 'website', label: 'Website' },
    { key: 'timezone', label: 'Timezone' },
  ];

  const missingRequired = requiredFields.filter(field => !gym[field.key as keyof GymData]);
  const missingOptional = optionalFields.filter(field => {
    const value = gym[field.key as keyof GymData];
    if (field.minLength) {
      return !value || (typeof value === 'string' && value.length < field.minLength);
    }
    return !value;
  });

  const totalFields = requiredFields.length + optionalFields.length;
  const completedFields = totalFields - missingRequired.length - missingOptional.length;
  const completionPercentage = Math.round((completedFields / totalFields) * 100);

  const isCompleted = missingRequired.length === 0 && missingOptional.length <= 1;

  const recommendations = [];
  if (missingRequired.length > 0) {
    recommendations.push(`Add required fields: ${missingRequired.map(f => f.label).join(', ')}`);
  }
  if (missingOptional.length > 0) {
    recommendations.push(`Consider adding: ${missingOptional.map(f => f.label).join(', ')}`);
  }

  return {
    isCompleted,
    completionPercentage,
    missingFields: [...missingRequired.map(f => f.label), ...missingOptional.map(f => f.label)],
    recommendations,
  };
}

/**
 * Calculate completion status for working hours
 */
export function calculateWorkingHoursCompletion(gym: GymData): SectionCompletion {
  const workingHours = gym.workingHours;
  
  if (!workingHours || !Array.isArray(workingHours) || workingHours.length === 0) {
    return {
      isCompleted: false,
      completionPercentage: 0,
      missingFields: ['Working Hours'],
      recommendations: ['Set your gym\'s operating hours for each day of the week'],
    };
  }

  // Check if at least 5 days have hours set
  const daysWithHours = workingHours.filter(day => 
    day.isOpen && day.openTime && day.closeTime
  ).length;

  const completionPercentage = Math.min(100, (daysWithHours / 7) * 100);
  const isCompleted = daysWithHours >= 5;

  const recommendations = [];
  if (daysWithHours < 5) {
    recommendations.push('Set operating hours for at least 5 days of the week');
  }
  if (daysWithHours < 7) {
    recommendations.push('Consider setting hours for all 7 days for better member experience');
  }

  return {
    isCompleted,
    completionPercentage,
    missingFields: isCompleted ? [] : ['Complete Working Hours'],
    recommendations,
  };
}

/**
 * Calculate completion status for amenities
 */
export function calculateAmenitiesCompletion(gym: GymData): SectionCompletion {
  const amenities = gym.amenities || [];
  const minAmenities = 3;
  const recommendedAmenities = 8;

  const completionPercentage = Math.min(100, (amenities.length / recommendedAmenities) * 100);
  const isCompleted = amenities.length >= minAmenities;

  const recommendations = [];
  if (amenities.length < minAmenities) {
    recommendations.push(`Add at least ${minAmenities} amenities to showcase your facilities`);
  } else if (amenities.length < recommendedAmenities) {
    recommendations.push(`Add more amenities (${recommendedAmenities} recommended) to attract members`);
  }

  return {
    isCompleted,
    completionPercentage,
    missingFields: isCompleted ? [] : ['More Amenities'],
    recommendations,
  };
}

/**
 * Calculate completion status for branding and images
 */
export function calculateBrandingCompletion(gym: GymData): SectionCompletion {
  const hasLogo = Boolean(gym.logoUrl);
  const hasCoverImage = Boolean(gym.coverImageUrl);
  const galleryImages = gym.images || [];
  const hasGallery = galleryImages.length >= 3;

  const components = [
    { name: 'Logo', completed: hasLogo, weight: 30 },
    { name: 'Cover Image', completed: hasCoverImage, weight: 30 },
    { name: 'Gallery Images', completed: hasGallery, weight: 40 },
  ];

  const completionPercentage = components.reduce((sum, component) => 
    sum + (component.completed ? component.weight : 0), 0
  );

  const isCompleted = hasLogo && hasCoverImage && hasGallery;
  const missingFields = components.filter(c => !c.completed).map(c => c.name);

  const recommendations = [];
  if (!hasLogo) recommendations.push('Upload a professional gym logo');
  if (!hasCoverImage) recommendations.push('Add an attractive cover image');
  if (!hasGallery) recommendations.push('Upload at least 3 gallery photos showcasing your facilities');

  return {
    isCompleted,
    completionPercentage,
    missingFields,
    recommendations,
  };
}

/**
 * Calculate overall gym profile completion
 */
export function calculateOverallCompletion(gym: GymData) {
  const sections = [
    { name: 'Basic Information', ...calculateBasicInfoCompletion(gym), weight: 30 },
    { name: 'Working Hours', ...calculateWorkingHoursCompletion(gym), weight: 25 },
    { name: 'Amenities', ...calculateAmenitiesCompletion(gym), weight: 20 },
    { name: 'Branding', ...calculateBrandingCompletion(gym), weight: 25 },
  ];

  const overallPercentage = sections.reduce((sum, section) => 
    sum + (section.completionPercentage * section.weight / 100), 0
  );

  const completedSections = sections.filter(s => s.isCompleted).length;
  const totalSections = sections.length;

  const allRecommendations = sections.flatMap(s => s.recommendations);
  const highPriorityMissing = sections
    .filter(s => !s.isCompleted && (s.name === 'Basic Information' || s.name === 'Working Hours'))
    .map(s => s.name);

  return {
    overallPercentage: Math.round(overallPercentage),
    completedSections,
    totalSections,
    sections,
    recommendations: allRecommendations.slice(0, 3), // Top 3 recommendations
    highPriorityMissing,
    isFullyCompleted: completedSections === totalSections,
  };
}

/**
 * Calculate completion status for a specific section by name
 */
export function calculateSectionCompletion(gym: GymData, sectionName: string): SectionCompletion {
  switch (sectionName) {
    case 'Basic Information':
      return calculateBasicInfoCompletion(gym);
    case 'Working Hours':
      return calculateWorkingHoursCompletion(gym);
    case 'Amenities':
      return calculateAmenitiesCompletion(gym);
    case 'Branding':
      return calculateBrandingCompletion(gym);
    default:
      return {
        isCompleted: false,
        completionPercentage: 0,
        missingFields: [`Unknown section: ${sectionName}`],
        recommendations: [`Please specify a valid section name`]
      };
  }
}

/**
 * Get next recommended action for profile completion
 */
export function getNextRecommendedAction(gym: GymData): {
  sectionId: string;
  sectionName: string;
  action: string;
  priority: 'high' | 'medium' | 'low';
} {
  const basicInfo = calculateBasicInfoCompletion(gym);
  const workingHours = calculateWorkingHoursCompletion(gym);
  const amenities = calculateAmenitiesCompletion(gym);
  const branding = calculateBrandingCompletion(gym);

  // Prioritize by importance and completion status
  if (!basicInfo.isCompleted) {
    return {
      sectionId: 'info',
      sectionName: 'Basic Information',
      action: 'Complete your gym\'s basic information',
      priority: 'high',
    };
  }

  if (!workingHours.isCompleted) {
    return {
      sectionId: 'schedule',
      sectionName: 'Working Hours',
      action: 'Set your gym\'s operating hours',
      priority: 'high',
    };
  }

  if (!amenities.isCompleted) {
    return {
      sectionId: 'info',
      sectionName: 'Amenities',
      action: 'Add your gym\'s amenities and equipment',
      priority: 'medium',
    };
  }

  if (!branding.isCompleted) {
    return {
      sectionId: 'gallery',
      sectionName: 'Branding & Images',
      action: 'Upload logo, cover image, and gallery photos',
      priority: 'medium',
    };
  }

  return {
    sectionId: 'overview',
    sectionName: 'Profile Complete',
    action: 'Your gym profile is complete!',
    priority: 'low',
  };
}