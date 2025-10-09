// src/server/api/routers/email/contact.ts
import { router, publicProcedure } from "../../trpc";
import { contactFormInput } from "./emailSchema";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { ApiResponse } from "@/types/types";

export const contactRouter = router({
  // Submit contact form
  submit: publicProcedure
    .input(contactFormInput)
    .mutation(async ({ input }) => {
      try {
        const emailService = getEmailNotificationService();
        const success = await emailService.sendContactFormSubmission(input);

        if (success) {
          return {
            success: true,
            message: "Your message has been sent successfully. We will get back to you soon!",
          } as ApiResponse<null>;
        } else {
          throw new Error("Failed to send contact form");
        }
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Contact form submission error:", error);
        return {
          success: false,
          message: "Failed to send your message. Please try again later.",
        } as ApiResponse<null>;
      }
    }),
});
