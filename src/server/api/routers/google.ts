// server/routers/google.ts
import { publicProcedure, router } from "@/server/trpc"; // adjust import as per your setup
import { z } from "zod";

export const googleRouter = router({
  autocomplete: publicProcedure
    .input(z.object({ input: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // <-- CHANGED TO .mutation
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        input.input
      )}&types=address&key=${apiKey}`;

      const res = await fetch(url);
      const data = await res.json();
      return data;
    }),

  placeDetails: publicProcedure
    .input(z.object({ place_id: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // <-- CHANGED TO .mutation
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${input.place_id}&fields=formatted_address,geometry&key=${apiKey}`;

      const res = await fetch(url);
      const data = await res.json();
      return data;
    }),
});
