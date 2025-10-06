// Migration seeder service - disabled after schema cleanup
// This service was part of the complex migration system that was removed

import { Gender } from '@prisma/client';

export class MigrationSeederService {
  static async seedFromExtractedData(requestId: string, extractedData: any) {
    console.log('Migration seeding disabled - simplified migration system in use');
    return { success: false, message: 'Seeding not available' };
  }
}
