import SuperAdminTicketClient from "./SuperAdminTicketClient";

export default function Page({ params }: { params: { ticketId: string } }) {
  return <SuperAdminTicketClient ticketId={params.ticketId} />;
}