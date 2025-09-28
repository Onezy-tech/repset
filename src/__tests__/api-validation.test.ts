import { describe, it, expect } from 'vitest';
import { bridgeManagementRouter } from '../server/api/routers/bridge-management';

describe('Installation Command API Validation', () => {
  it('should have all required API endpoints', () => {
    const router = bridgeManagementRouter._def;
    const procedures = Object.keys(router.procedures);

    // Verify all required endpoints exist
    const requiredEndpoints = [
      'generateInstallationCommand',
      'validateInstallationCommand', 
      'logInstallationProgress',
      'getInstallationCommandStatus',
      'revokeInstallationCommand'
    ];

    for (const endpoint of requiredEndpoints) {
      expect(procedures).toContain(endpoint);
    }
  });

  it('should have correct procedure types', () => {
    const router = bridgeManagementRouter._def;
    
    // generateInstallationCommand should be protected (requires auth)
    expect(router.procedures.generateInstallationCommand._def.type).toBe('mutation');
    
    // validateInstallationCommand should be public (called by PowerShell)
    expect(router.procedures.validateInstallationCommand._def.type).toBe('mutation');
    
    // logInstallationProgress should be public (called by PowerShell)
    expect(router.procedures.logInstallationProgress._def.type).toBe('mutation');
    
    // getInstallationCommandStatus should be protected (requires auth)
    expect(router.procedures.getInstallationCommandStatus._def.type).toBe('query');
    
    // revokeInstallationCommand should be protected (requires auth)
    expect(router.procedures.revokeInstallationCommand._def.type).toBe('mutation');
  });

  it('should have proper input validation schemas', () => {
    const router = bridgeManagementRouter._def;
    
    // All procedures should have input validation
    const proceduresWithInputs = [
      'generateInstallationCommand',
      'validateInstallationCommand',
      'logInstallationProgress', 
      'getInstallationCommandStatus',
      'revokeInstallationCommand'
    ];

    for (const procedureName of proceduresWithInputs) {
      const procedure = router.procedures[procedureName];
      expect(procedure._def.inputs).toBeDefined();
      expect(procedure._def.inputs.length).toBeGreaterThan(0);
    }
  });
});