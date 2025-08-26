import { TicketCreateForm } from "@/components/support/TicketCreateForm";
import type { GymRole } from "@/types/support";
import { GymRole as GymRoleEnum } from "@prisma/client";

interface PageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function NewStaffTicketPage({ params }: PageProps) {
  const { gymId } = await params;
  
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create Support Ticket</h1>
        <p className="text-muted-foreground">
          Submit a new support request from your staff dashboard
        </p>
      </div>
      
      <TicketCreateForm
        dashboardContext="staff"
        originatingRole={"STAFF" as GymRole}
        gymId={gymId}
      />
    </div>
  );
}