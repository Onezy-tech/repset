import { TicketCreateForm } from "@/components/support/TicketCreateForm";
import { GymRole } from "@/types/support"; // Import GymRole from the same location as TicketCreateForm expects

interface PageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function NewMemberTicketPage({ params }: PageProps) {
  const { gymId } = await params;
  
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create Support Ticket</h1>
        <p className="text-muted-foreground">
          Submit a new support request from your member dashboard
        </p>
      </div>
      
      <TicketCreateForm
        dashboardContext="member"
        originatingRole={"MEMBER" as GymRole}
        gymId={gymId}
      />
    </div>
  );
}