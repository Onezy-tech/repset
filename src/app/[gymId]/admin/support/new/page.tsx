import { TicketCreateForm } from "@/components/support/TicketCreateForm";
import { GymRole } from "@/types/support";

interface PageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function NewAdminTicketPage({ params }: PageProps) {
  const { gymId } = await params;
  
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create Support Ticket</h1>
        <p className="text-muted-foreground">
          Submit a new support request from your admin dashboard
        </p>
      </div>
      
      <TicketCreateForm
        dashboardContext="admin"
        originatingRole={"ADMIN" as GymRole}
        gymId={gymId}
      />
    </div>
  );
}