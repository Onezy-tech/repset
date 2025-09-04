// Helper functions to display enum values in user-friendly format

export const formatGender = (gender: string | null): string => {
  if (!gender) return "";
  switch (gender) {
    case "MALE":
      return "Male";
    case "FEMALE":
      return "Female";
    case "OTHER":
      return "Other";
    default:
      return "";
  }
};

export const formatSleepHours = (sleepHours: string | null): string => {
  if (!sleepHours) return "";
  switch (sleepHours) {
    case "FIVE_TO_SIX":
      return "5-6 hours";
    case "SIX_TO_SEVEN":
      return "6-7 hours";
    case "SEVEN_TO_EIGHT":
      return "7-8 hours";
    case "EIGHT_PLUS":
      return "8+ hours";
    default:
      return "";
  }
};

export const formatStressLevel = (stressLevel: string | null): string => {
  if (!stressLevel) return "";
  switch (stressLevel) {
    case "LOW":
      return "Low";
    case "MODERATE":
      return "Moderate";
    case "HIGH":
      return "High";
    default:
      return "";
  }
};

export const formatTimeline = (timeline: string | null): string => {
  if (!timeline) return "";
  switch (timeline) {
    case "THREE_MONTHS":
      return "3 Months";
    case "SIX_MONTHS":
      return "6 Months";
    case "TWELVE_MONTHS":
      return "12 Months";
    default:
      return "";
  }
};

export const formatDate = (date: string | Date | null): string => {
  if (!date) return "";
  const dateObj = typeof date === "string" ? new Date(date) : date;
  return dateObj.toISOString().split("T")[0] || ""; // Returns YYYY-MM-DD format
};
