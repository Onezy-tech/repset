// Migration seeder service - disabled after schema cleanup
// This service was part of the complex migration system that was removed

import {  Gender  } from "@/lib/prisma/generated/client.js";

export class MigrationSeederService {
  static async seedFromExtractedData(requestId: string, extractedData: any) {
    return { success: false, message: 'Seeding not available' };
  }
}
