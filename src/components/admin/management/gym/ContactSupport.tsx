"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Phone, Mail } from "lucide-react";

export const ContactSupport: React.FC = () => {
  const handleCreateTicket = () => {
    // TODO: Implement ticket creation logic
    console.log("Creating support ticket...");
  };

  return (
    <Card className="bg-white shadow-md p-0 pb-4">
      <CardHeader className="bg-background rounded-t-lg text-white p-2">
        <CardTitle className="font-bold text-lg m-0 p-0 text-center">
          Need Help?
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600 mb-4">
          Have questions or need assistance? Our support team is here to help.
        </p>
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleCreateTicket}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Create Support Ticket
          </Button>
          <Button variant="outline" className="w-full justify-start" asChild>
            <a href="tel:+1234567890">
              <Phone className="w-4 h-4 mr-2" />
              Call Support
            </a>
          </Button>
          <Button variant="outline" className="w-full justify-start" asChild>
            <a href="mailto:support@example.com">
              <Mail className="w-4 h-4 mr-2" />
              Email Support
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
