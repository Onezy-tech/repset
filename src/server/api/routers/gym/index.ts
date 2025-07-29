// src/server/routers/gym/index.ts
import { router } from "../../../trpc";
import { createGymRouter } from "./createGym";
import { getGymsRouter } from "./getGyms";
import { getByIdRouter } from "./getGymById";
import { updateGymRouter } from "./updateGym";
import { deleteGymRouter } from "./deleteGym";
import { myGymsRouter } from "./myGyms";
import { amenitiesRouter } from "./amenities";
import { createPlanRouter } from "./createPlan";
import { getGymPlansRouter } from "./getGymPlans";

export const gymRouter = router({
  create: createGymRouter,
  list: getGymsRouter,
  byId: getByIdRouter,
  update: updateGymRouter,
  delete: deleteGymRouter,
  my: myGymsRouter,
  amenities: amenitiesRouter,
  createPlan: createPlanRouter,
  getPlans: getGymPlansRouter,
});


