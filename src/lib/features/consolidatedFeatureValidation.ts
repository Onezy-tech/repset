/**
 * Validation utilities for consolidated feature metadata
 */

import {
    CapabilityDefinition,
    ConsolidatedFeatureCodes,
    ConsolidatedFeatureMetadata,
    ConsolidatedFeatureValidationResult,
    TierLimitation,
} from "@/types/consolidated-features";
import { PermissionLevel } from "@prisma/client";

/**
 * Validates consolidated feature metadata structure
 */
export function validateConsolidatedFeatureMetadata(
    metadata: ConsolidatedFeatureMetadata,
    featureCode: string
): ConsolidatedFeatureValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate tierLimitations
    if (!metadata.tierLimitations || Object.keys(metadata.tierLimitations).length === 0) {
        errors.push("tierLimitations is required and must contain at least one tier");
    } else {
        // Validate each tier limitation
        Object.entries(metadata.tierLimitations).forEach(([tier, limitation]) => {
            const tierNumber = parseInt(tier);

            if (isNaN(tierNumber) || tierNumber < 1) {
                errors.push(`Invalid tier number: ${tier}. Tier must be a positive integer`);
            }

            const validationResult = validateTierLimitation(limitation, tierNumber);
            errors.push(...validationResult.errors);
            warnings.push(...validationResult.warnings);
        });

        // Check for tier progression logic
        const tiers = Object.keys(metadata.tierLimitations).map(Number).sort();
        for (let i = 1; i < tiers.length; i++) {
            const lowerTier = metadata.tierLimitations[tiers[i - 1]!]!;
            const higherTier = metadata.tierLimitations[tiers[i]!]!;

            const progressionWarnings = validateTierProgression(lowerTier, higherTier, tiers[i - 1]!, tiers[i]!);
            warnings.push(...progressionWarnings);
        }
    }

    // Validate capabilities
    if (!metadata.capabilities || Object.keys(metadata.capabilities).length === 0) {
        warnings.push("No capabilities defined. Consider adding capability definitions for better access control");
    } else {
        Object.entries(metadata.capabilities).forEach(([capabilityName, capability]) => {
            const validationResult = validateCapabilityDefinition(capability, capabilityName);
            errors.push(...validationResult.errors);
            warnings.push(...validationResult.warnings);
        });

        // Validate capability dependencies
        const dependencyErrors = validateCapabilityDependencies(metadata.capabilities);
        errors.push(...dependencyErrors);
    }

    // Validate config if present
    if (metadata.config) {
        const configValidation = validateFeatureConfig(metadata.config, featureCode);
        errors.push(...configValidation.errors);
        warnings.push(...configValidation.warnings);
    }

    // Validate legacy mapping if present
    if (metadata.legacyMapping) {
        const legacyValidation = validateLegacyMapping(metadata.legacyMapping, featureCode);
        warnings.push(...legacyValidation.warnings);
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
    };
}

/**
 * Validates a single tier limitation
 */
function validateTierLimitation(
    limitation: TierLimitation,
    tier: number
): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate features array
    if (!Array.isArray(limitation.features)) {
        errors.push(`Tier ${tier}: features must be an array`);
    } else if (limitation.features.length === 0) {
        warnings.push(`Tier ${tier}: no features defined`);
    }

    // Validate restrictions array
    if (!Array.isArray(limitation.restrictions)) {
        errors.push(`Tier ${tier}: restrictions must be an array`);
    }

    // Validate numeric limits
    if (limitation.maxMembers !== undefined) {
        if (typeof limitation.maxMembers !== 'number' || (limitation.maxMembers < -1 || limitation.maxMembers === 0)) {
            errors.push(`Tier ${tier}: maxMembers must be a positive number or -1 for unlimited`);
        }
    }

    if (limitation.maxStaff !== undefined) {
        if (typeof limitation.maxStaff !== 'number' || (limitation.maxStaff < -1 || limitation.maxStaff === 0)) {
            errors.push(`Tier ${tier}: maxStaff must be a positive number or -1 for unlimited`);
        }
    }

    if (limitation.maxLocations !== undefined) {
        if (typeof limitation.maxLocations !== 'number' || (limitation.maxLocations < -1 || limitation.maxLocations === 0)) {
            errors.push(`Tier ${tier}: maxLocations must be a positive number or -1 for unlimited`);
        }
    }

    return { errors, warnings };
}

/**
 * Validates tier progression logic (higher tiers should have more features)
 */
function validateTierProgression(
    lowerTier: TierLimitation,
    higherTier: TierLimitation,
    lowerTierNumber: number,
    higherTierNumber: number
): string[] {
    const warnings: string[] = [];

    // Check if higher tier has more features
    if (higherTier.features.length < lowerTier.features.length) {
        warnings.push(`Tier ${higherTierNumber} has fewer features than tier ${lowerTierNumber}`);
    }

    // Check if higher tier has fewer restrictions
    if (higherTier.restrictions.length > lowerTier.restrictions.length) {
        warnings.push(`Tier ${higherTierNumber} has more restrictions than tier ${lowerTierNumber}`);
    }

    // Check numeric limits progression
    if (lowerTier.maxMembers && higherTier.maxMembers) {
        if (higherTier.maxMembers !== -1 && lowerTier.maxMembers > higherTier.maxMembers) {
            warnings.push(`Tier ${higherTierNumber} has lower maxMembers than tier ${lowerTierNumber}`);
        }
    }

    if (lowerTier.maxStaff && higherTier.maxStaff) {
        if (higherTier.maxStaff !== -1 && lowerTier.maxStaff > higherTier.maxStaff) {
            warnings.push(`Tier ${higherTierNumber} has lower maxStaff than tier ${lowerTierNumber}`);
        }
    }

    if (lowerTier.maxLocations && higherTier.maxLocations) {
        if (higherTier.maxLocations !== -1 && lowerTier.maxLocations > higherTier.maxLocations) {
            warnings.push(`Tier ${higherTierNumber} has lower maxLocations than tier ${lowerTierNumber}`);
        }
    }

    return warnings;
}

/**
 * Validates a single capability definition
 */
function validateCapabilityDefinition(
    capability: CapabilityDefinition,
    capabilityName: string
): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate required tier
    if (typeof capability.requiredTier !== 'number' || capability.requiredTier < 1) {
        errors.push(`Capability ${capabilityName}: requiredTier must be a positive integer`);
    }

    // Validate description
    if (!capability.description || capability.description.trim().length === 0) {
        warnings.push(`Capability ${capabilityName}: description is empty or missing`);
    }

    // Validate dependencies if present
    if (capability.dependsOn) {
        if (!Array.isArray(capability.dependsOn)) {
            errors.push(`Capability ${capabilityName}: dependsOn must be an array`);
        } else if (capability.dependsOn.includes(capabilityName)) {
            errors.push(`Capability ${capabilityName}: cannot depend on itself`);
        }
    }

    return { errors, warnings };
}

/**
 * Validates capability dependencies for circular references
 */
function validateCapabilityDependencies(
    capabilities: Record<string, CapabilityDefinition>
): string[] {
    const errors: string[] = [];
    const capabilityNames = Object.keys(capabilities);

    // Check for missing dependencies
    Object.entries(capabilities).forEach(([capabilityName, capability]) => {
        if (capability.dependsOn) {
            capability.dependsOn.forEach(dependency => {
                if (!capabilityNames.includes(dependency)) {
                    errors.push(`Capability ${capabilityName}: depends on undefined capability '${dependency}'`);
                }
            });
        }
    });

    // Check for circular dependencies
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    function hasCircularDependency(capabilityName: string): boolean {
        if (recursionStack.has(capabilityName)) {
            return true;
        }
        if (visited.has(capabilityName)) {
            return false;
        }

        visited.add(capabilityName);
        recursionStack.add(capabilityName);

        const capability = capabilities[capabilityName];
        if (capability?.dependsOn) {
            for (const dependency of capability.dependsOn) {
                if (hasCircularDependency(dependency)) {
                    return true;
                }
            }
        }

        recursionStack.delete(capabilityName);
        return false;
    }

    capabilityNames.forEach(capabilityName => {
        if (hasCircularDependency(capabilityName)) {
            errors.push(`Circular dependency detected involving capability '${capabilityName}'`);
        }
    });

    return errors;
}

/**
 * Validates feature configuration
 */
function validateFeatureConfig(
    config: NonNullable<ConsolidatedFeatureMetadata['config']>,
    featureCode: string
): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate defaultPermissionLevel
    if (config.defaultPermissionLevel) {
        const validPermissionLevels = Object.values(PermissionLevel);
        if (!validPermissionLevels.includes(config.defaultPermissionLevel)) {
            errors.push(`Invalid defaultPermissionLevel: ${config.defaultPermissionLevel}`);
        }
    }

    // Validate category
    if (config.category) {
        const validCategories = ['core', 'analytics', 'staff', 'communication', 'integration', 'advanced'];
        if (!validCategories.includes(config.category)) {
            warnings.push(`Unusual category '${config.category}' for feature ${featureCode}`);
        }
    }

    return { errors, warnings };
}

/**
 * Validates legacy mapping
 */
function validateLegacyMapping(
    legacyMapping: NonNullable<ConsolidatedFeatureMetadata['legacyMapping']>,
    featureCode: string
): { warnings: string[] } {
    const warnings: string[] = [];

    // Check if legacy codes are provided
    if (!legacyMapping.basicFeatureCode && !legacyMapping.advancedFeatureCode) {
        warnings.push(`Feature ${featureCode}: legacy mapping provided but no legacy codes specified`);
    }

    // Validate legacy code format
    if (legacyMapping.basicFeatureCode && !legacyMapping.basicFeatureCode.includes('BASIC')) {
        warnings.push(`Feature ${featureCode}: basicFeatureCode should typically contain 'BASIC'`);
    }

    if (legacyMapping.advancedFeatureCode && !legacyMapping.advancedFeatureCode.includes('ADVANCED')) {
        warnings.push(`Feature ${featureCode}: advancedFeatureCode should typically contain 'ADVANCED'`);
    }

    return { warnings };
}

/**
 * Validates that a feature code is a valid consolidated feature
 */
export function isValidConsolidatedFeatureCode(featureCode: string): boolean {
    return Object.values(ConsolidatedFeatureCodes).includes(featureCode as ConsolidatedFeatureCodes);
}

/**
 * Validates metadata against a specific feature code's requirements
 */
export function validateMetadataForFeatureCode(
    metadata: ConsolidatedFeatureMetadata,
    featureCode: string
): ConsolidatedFeatureValidationResult {
    const baseValidation = validateConsolidatedFeatureMetadata(metadata, featureCode);
    const errors = [...baseValidation.errors];
    const warnings = [...baseValidation.warnings];

    // Feature-specific validation rules
    switch (featureCode) {
        case ConsolidatedFeatureCodes.MEMBER_MANAGEMENT:
            if (!metadata.tierLimitations[1]?.maxMembers) {
                warnings.push("Member management should define maxMembers for tier 1");
            }
            break;

        case ConsolidatedFeatureCodes.STAFF_MANAGEMENT:
            if (!metadata.tierLimitations[1]?.maxStaff) {
                warnings.push("Staff management should define maxStaff for tier 1");
            }
            break;

        case ConsolidatedFeatureCodes.GYM_MANAGEMENT:
            if (!metadata.tierLimitations[1]?.maxLocations) {
                warnings.push("Gym management should define maxLocations for tier 1");
            }
            break;
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
    };
}

/**
 * Creates default metadata for a consolidated feature
 */
export function createDefaultMetadata(featureCode: string): ConsolidatedFeatureMetadata {
    const metadata: ConsolidatedFeatureMetadata = {
        tierLimitations: {
            1: {
                features: ["basic"],
                restrictions: ["advanced", "premium"],
            },
            2: {
                features: ["basic", "advanced"],
                restrictions: ["premium"],
            },
            3: {
                features: ["basic", "advanced", "premium"],
                restrictions: [],
            },
        },
        capabilities: {
            basic: {
                requiredTier: 1,
                description: "Basic functionality",
                isDefault: true,
            },
            advanced: {
                requiredTier: 2,
                description: "Advanced functionality",
                dependsOn: ["basic"],
            },
            premium: {
                requiredTier: 3,
                description: "Premium functionality",
                dependsOn: ["advanced"],
            },
        },
        config: {
            supportsMultiTenant: true,
            defaultPermissionLevel: PermissionLevel.LIMITED,
            category: "core",
            requiresIntegration: false,
        },
    };

    return metadata;
}