import SuperAdminTicketClient from "./SuperAdminTicketClient";

export default async function Page({ params }: any) {
  const { ticketId } = await params;
  return <SuperAdminTicketClient ticketId={ticketId} />;
}