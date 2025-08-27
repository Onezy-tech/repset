import SuperAdminTicketClient from "./SuperAdminTicketClient";

export default function Page({ params }: any) {
  return <SuperAdminTicketClient ticketId={params.ticketId} />;
}