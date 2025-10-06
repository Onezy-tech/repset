// src/server/routers/gym/index.ts
import { router } from "../../trpc";
import { amenitiesRouter } from "./amenities";
import { attendanceStatsRouter } from "./attendance/attendanceStats";
import { createGymRouter } from "./createGym";
import { adminDashboardRouter } from "./dashboard/adminDashboard";
import { deleteGymRouter } from "./deleteGym";
import { getByIdRouter } from "./getGymById";
import { getGymsRouter } from "./getGyms";
import { getUserRoleRouter } from "./getUserRole";
import { gymImagesRouter } from "./images";
import { invitesRouter } from "./invites";
import { gymMembersRouter } from "./member/gymMembers";
import { memberInvitesRouter } from "./member/memberInvites";
import { myGymsRouter } from "./myGyms";
// import { gymPairCodeRouter } from "./pairCode"; // Commented out until pairCode router is implemented
import { gymPaymentsRouter } from "./payments/gymPayments";
import { createPlanRouter } from "./plans/createPlan";
import { getGymPlansRouter } from "./plans/getGymPlans";
import { attendanceRouter as staffAttendanceRouter } from "./staff/attendanceRouter";
import { enhancedStaffRouter } from "./staff/enhancedStaffRouter";
import { gymStaffRouter } from "./staff/gymStaff";
import { paymentTrackingRouter } from "./staff/paymentTrackingRouter";
import { payrollRouter } from "./staff/payrollRouter";
import { roleRouter } from "./staff/roleRouter";
import { simplifiedAttendanceRouter } from "./staff/simplifiedAttendanceRouter";
import { staffInvitesRouter } from "./staff/staffInvites";
import { staffSalaryRouter } from "./staff/staffSalaryRouter";
import { gymStatusRouter } from "./status";
import { financialAnalyticsRouter } from "./subscription/financialAnalytics";
import { paymentManagementRouter } from "./subscription/paymentManagement";
import { subscriptionManagementRouter } from "./subscription/subscriptionManagement";
import { updateGymRouter } from "./updateGym";

export const gymRouter = router({
  create: createGymRouter,
  list: getGymsRouter,
  byId: getByIdRouter,
  update: updateGymRouter,
  delete: deleteGymRouter,
  my: myGymsRouter,
  amenities: amenitiesRouter,
  images: gymImagesRouter,
  gymPlan: createPlanRouter,
  plans: getGymPlansRouter,
  memberInvites: memberInvitesRouter,
  members: gymMembersRouter,
  staff: gymStaffRouter,
  staffInvites: staffInvitesRouter,
  enhancedStaff: enhancedStaffRouter,
  staffAttendance: staffAttendanceRouter,
  simplifiedAttendance: simplifiedAttendanceRouter,
  paymentTracking: paymentTrackingRouter,
  payroll: payrollRouter,
  staffSalary: staffSalaryRouter,
  roles: roleRouter,
  invites: invitesRouter,
  status: gymStatusRouter,
  payments: gymPaymentsRouter,
  attendanceStats: attendanceStatsRouter,
  // pairCode: gymPairCodeRouter, // Commented out until pairCode router is implemented
  getUserRole: getUserRoleRouter.getUserRole,
  adminDashboard: adminDashboardRouter,
  subscriptionManagement: subscriptionManagementRouter,
  paymentManagement: paymentManagementRouter,
  financialAnalytics: financialAnalyticsRouter,
});


