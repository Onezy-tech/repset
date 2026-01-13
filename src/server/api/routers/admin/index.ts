// src/server/api/routers/admin/index.ts

import { router, secureAdminProcedure } from "../../trpc";
import { adminBiometricAttendanceRouter } from "./biometricAttendance";
import { cleanupMaintenanceRouter } from "./cleanupMaintenance";
import { eventTriggerRouter } from "./eventTrigger";
import { inviteExpirationRouter } from "./inviteExpiration";
import { monitoringRouter } from "./monitoring";
import { officialWhatsappRouter } from "./officialWhatsapp";
import { adminQRAttendanceRouter } from "./qrAttendance";
import { whatsappRouter } from "./whatsapp";
import { whatsappTemplateRouter } from "./whatsappTemplate";

export const adminRouter = router({
  // Test procedure to verify admin router is working - ADMIN access
  test: secureAdminProcedure.query(() => {
    return { success: true, message: "Admin router is working - gym owner access confirmed" };
  }),
  cleanupMaintenance: cleanupMaintenanceRouter,
  inviteExpiration: inviteExpirationRouter,
  monitoring: monitoringRouter,
  whatsapp: whatsappRouter,
  officialWhatsapp: officialWhatsappRouter,
  whatsappTemplate: whatsappTemplateRouter,
  eventTrigger: eventTriggerRouter,
  qrAttendance: adminQRAttendanceRouter,
  biometricAttendance: adminBiometricAttendanceRouter,
});