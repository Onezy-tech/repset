"use client";

import { useUser } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { ChatInterface } from "@/components/support/ChatInterface";
import SupportErrorBoundary from "@/components/support/SupportErrorBoundary";

// Loading component for the admin ticket chat page
function AdminTicketChatSkeleton() {
  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b bg-white px-6 py-4">
        <div className="h-6 bg-gray-200 rounded w-48 mb-2 animate-pulse"></div>
        <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
      </div>
      
      <div className="flex-1 p-6 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
            <div className="max-w-xs lg:max-w-md">
              <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
              <div className="h-16 bg-gray-200 rounded-lg animate-pulse"></div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="border-t bg-white p-4">
        <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
      </div>
    </div>
  );
}

// Main admin ticket chat page content
function AdminTicketChatContent() {
  const { user, isLoaded } = useUser();
  const params = useParams();
  const gymId = params.gymId as string;
  const ticketId = params.ticketId as string;

  if (!isLoaded) {
    return <AdminTicketChatSkeleton />;
  }

  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="h-[calc(100vh-4rem)]">
      <ChatInterface 
        ticketId={ticketId}
        currentUser={user}
        dashboardContext="admin"
        gymId={gymId}
      />
    </div>
  );
}

export default function AdminTicketChatPage() {
  return (
    <SupportErrorBoundary>
      <Suspense fallback={<AdminTicketChatSkeleton />}>
        <AdminTicketChatContent />
      </Suspense>
    </SupportErrorBoundary>
  );
}