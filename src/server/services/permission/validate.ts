/**
 * Simple validation script to check PermissionService implementation
 * This can be run to verify the service compiles and basic functionality works
 */

import { GymRole, PlatformRole } from '@/types/types';
import { PermissionService } from './permissionService';

async function validatePermissionService() {
    const service = new PermissionService();

    // Test role hierarchy
    const platformHierarchy = await service.getRoleHierarchy(PlatformRole.ADMIN);
    const gymHierarchy = await service.getRoleHierarchy(GymRole.STAFF);
    }

// Only run if this file is executed directly
if (require.main === module) {
    validatePermissionService().catch(console.error);
}

export { validatePermissionService };
