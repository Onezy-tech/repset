import { getMemberProfile } from "./memberProfileService";
import { transformApiDataToFormData } from "@/lib/member/profile-utils";
import { getProfileCompletionStatus } from "@/lib/member/profile-completion";
import type {
  ServiceContext,
  ProfileCompletionStatus,
} from "@/types/service";

export interface ProfileCompletionResult extends ProfileCompletionStatus {
  profile?: any;
}

/**
 * Check if user's profile is complete with all required fields
 * @param ctx - Service context with prisma and user
 * @returns Comprehensive profile completion status and details
 */
export async function checkProfileCompletion(
  ctx: ServiceContext
): Promise<ProfileCompletionResult> {
  try {
    // Get the member profile
    const memberProfile = await getMemberProfile(ctx);

    // Transform to form data format for validation
    const formProfile = transformApiDataToFormData(memberProfile);

    // Get comprehensive completion status
    const completionStatus = getProfileCompletionStatus(formProfile);

    return {
      ...completionStatus,
      profile: memberProfile,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking profile completion:", error);

    // If profile doesn't exist or there's an error, consider it incomplete
    return {
      isComplete: false,
      missingFields: [],
      completionPercentage: 0,
    };
  }
}
