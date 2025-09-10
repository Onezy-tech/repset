// Dashboard service exports
export * from "./activityFeed";

// Re-export types and utils from their proper locations
export * from "@/server/types/dashboard";
export * from "@/server/utils/dashboard";

// Export individual functions to avoid module resolution issues
export { getAdminKPIs } from "./adminKPIs";
export { getChartData } from "./chartData";

