// src/server/routers/gym/index.ts
import { router } from "../../trpc";
import { createGymRouter } from "./createGym";
import { getGymsRouter } from "./getGyms";
import { getByIdRouter } from "./getGymById";
import { updateGymRouter } from "./updateGym";
import { deleteGymRouter } from "./deleteGym";
import { myGymsRouter } from "./myGyms";
import { amenitiesRouter } from "./amenities";
import { createPlanRouter } from "./plans/createPlan";
import { getGymPlansRouter } from "./plans/getGymPlans";
import { memberInvitesRouter } from "./member/memberInvites";
import { gymMembersRouter } from "./member/gymMembers";
import { staffInvitesRouter } from "./staff/staffInvites";
import { gymStaffRouter } from "./staff/gymStaff";
import { gymStatusRouter } from "./status";
import { gymPaymentsRouter } from "./payments/gymPayments";
import { attendanceStatsRouter } from "./attendance/attendanceStats";
import { invitesRouter } from "./invites";
import { gymPairCodeRouter } from "./pairCode";

export const gymRouter = router({
  create: createGymRouter,
  list: getGymsRouter,
  byId: getByIdRouter,
  update: updateGymRouter,
  delete: deleteGymRouter,
  my: myGymsRouter,
  amenities: amenitiesRouter,
  gymPlan: createPlanRouter,
  plans: getGymPlansRouter,
  memberInvites: memberInvitesRouter,
  members: gymMembersRouter,
  staff: gymStaffRouter,
  staffInvites: staffInvitesRouter,
  invites: invitesRouter,
  status: gymStatusRouter,
  payments: gymPaymentsRouter,
  attendanceStats: attendanceStatsRouter,
  pairCode: gymPairCodeRouter,
});


