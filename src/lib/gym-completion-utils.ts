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
    { key: 'description', label: 'Description', minLength: 20 }, // Reduced from 50 to 20
    { key: 'website', label: 'Website' },
    { key: 'timezone', label: 'Timezone' },
  ];

  const missingRequired = requiredFields.filter(field => {
    const value = gym[field.key as keyof GymData];
    return !value || (typeof value === 'string' && value.trim() === '');
  });

  const missingOptional = optionalFields.filter(field => {
    const value = gym[field.key as keyof GymData];
    if (field.minLength) {
      return !value || (typeof value === 'string' && value.trim().length < field.minLength);
    }
    return !value || (typeof value === 'string' && value.trim() === '');
  });

  const totalFields = requiredFields.length + optionalFields.length;
  const completedFields = totalFields - missingRequired.length - missingOptional.length;
  const completionPercentage = Math.round((completedFields / totalFields) * 100);

  // Fixed completion criteria - require all required fields AND all optional fields for 100%
  const isCompleted = missingRequired.length === 0 && missingOptional.length === 0;

  const recommendations = [];
  if (missingRequired.length > 0) {
    recommendations.push(`Add required fields: ${missingRequired.map(f => f.label).join(', ')}`);
  }
  if (missingOptional.length > 0) {
    recommendations.push(`Consider adding: ${missingOptional.slice(0, 2).map(f => f.label).join(', ')}`);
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

  if (!workingHours) {
    return {
      isCompleted: false,
      completionPercentage: 0,
      missingFields: ['Working Hours'],
      recommendations: ['Set your gym\'s operating hours for each day of the week'],
    };
  }



  // Create a map of days to check if all 7 days are configured
  const requiredDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayMap = new Map();

  // Parse and map the working hours properly
  let parsedHours: any[] = [];
  if (Array.isArray(workingHours)) {
    parsedHours = workingHours;
  } else if (typeof workingHours === 'string') {
    try {
      const parsed = JSON.parse(workingHours);
      parsedHours = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      parsedHours = [];
    }
  } else if (typeof workingHours === 'object' && workingHours !== null) {
    parsedHours = Array.isArray(workingHours) ? workingHours : [workingHours];
  }

  // Map each day's configuration
  parsedHours.forEach(dayHour => {
    if (dayHour && dayHour.day) {
      dayMap.set(dayHour.day, dayHour);
    }
  });

  // Count valid days (either properly configured open days or closed days)
  let validDaysCount = 0;

  requiredDays.forEach(day => {
    const dayConfig = dayMap.get(day);

    if (dayConfig) {
      const openTime = dayConfig.openTime || dayConfig.open;
      const closeTime = dayConfig.closeTime || dayConfig.close;

      // Valid if either closed OR has proper open/close times
      const isValid = !dayConfig.isOpen || (
        dayConfig.isOpen &&
        openTime &&
        closeTime &&
        openTime.trim() !== '' &&
        closeTime.trim() !== ''
      );

      if (isValid) {
        validDaysCount++;
      }
    }
  });



  const isCompleted = validDaysCount === 7;
  const completionPercentage = isCompleted ? 100 : Math.round((validDaysCount / 7) * 100);

  const recommendations = [];
  const configuredDays = dayMap.size;

  if (configuredDays < 7) {
    recommendations.push(`Configure all 7 days of the week (${7 - configuredDays} days missing)`);
  } else if (validDaysCount < 7) {
    recommendations.push(`Fix ${7 - validDaysCount} day(s) with invalid hours or mark them as closed`);
  }

  return {
    isCompleted,
    completionPercentage,
    missingFields: isCompleted ? [] : ['Complete Working Hours Configuration'],
    recommendations,
  };
}

/**
 * Calculate completion status for amenities
 */
export function calculateAmenitiesCompletion(gym: GymData): SectionCompletion {
  let amenitiesCount = 0;

  // Handle different amenities formats
  if (gym.amenities) {
    if (Array.isArray(gym.amenities)) {
      amenitiesCount = gym.amenities.length;
    }
  } else if ((gym as any).amenitiesJson) {
    // Handle amenitiesJson field from database
    const amenitiesJson = (gym as any).amenitiesJson;
    if (typeof amenitiesJson === 'string') {
      try {
        const parsed = JSON.parse(amenitiesJson);
        amenitiesCount = Array.isArray(parsed) ? parsed.length : 0;
      } catch (e) {
        amenitiesCount = 0;
      }
    } else if (Array.isArray(amenitiesJson)) {
      amenitiesCount = amenitiesJson.length;
    }
  }

  const minAmenities = 3; // Minimum required amenities
  const recommendedAmenities = 6; // Recommended for 100% completion

  const completionPercentage = Math.min(100, Math.round((amenitiesCount / recommendedAmenities) * 100));
  const isCompleted = amenitiesCount >= recommendedAmenities; // Require recommended amount for completion

  const recommendations = [];
  if (amenitiesCount < minAmenities) {
    recommendations.push(`Add at least ${minAmenities} amenities to showcase your facilities`);
  } else if (amenitiesCount < recommendedAmenities) {
    recommendations.push(`Add ${recommendedAmenities - amenitiesCount} more amenities for complete profile`);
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

  const overallPercentage = sections.reduce((sum, section) => {
    // If section is marked as completed, use full weight, otherwise use proportional
    const sectionContribution = section.isCompleted
      ? section.weight
      : (section.completionPercentage * section.weight / 100);
    return sum + sectionContribution;
  }, 0);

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