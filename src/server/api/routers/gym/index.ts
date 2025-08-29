// src/server/routers/gym/index.ts
import { createTRPCRouter } from "../../trpc";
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
import { staffInvitesRouter } from "./staff/staffInvites";
import { gymStatusRouter } from "./status";

export const gymRouter = createTRPCRouter({
  create: createGymRouter,
  list: getGymsRouter,
  byId: getByIdRouter,
  update: updateGymRouter,
  delete: deleteGymRouter,
  my: myGymsRouter,
  amenities: amenitiesRouter,
  gymPlan: createPlanRouter,
  getPlans: getGymPlansRouter,
  memberInvites: memberInvitesRouter,
  staffInvites: staffInvitesRouter,
  status: gymStatusRouter,
});


