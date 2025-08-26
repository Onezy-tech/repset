"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface TicketStatsProps {
  stats: {
    total: number;
    open: number;
    pending: number;
    resolved: number;
    closed: number;
    urgent?: number;
  };
  isLoading?: boolean;
  showUrgent?: boolean;
}

export default function TicketStats({ stats, isLoading = false, showUrgent = false }: TicketStatsProps) {
  if (isLoading) {
    return (
      <div className={`grid gap-6 md:grid-cols-2 lg:grid-cols-${showUrgent ? '5' : '4'}`}>
        {Array.from({ length: showUrgent ? 5 : 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-12 animate-pulse"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: "Total Tickets",
      value: stats.total,
      icon: MessageCircle,
      color: "text-muted-foreground",
      bgColor: "",
    },
    {
      title: "Open",
      value: stats.open,
      icon: AlertCircle,
      color: "text-orange-500",
      bgColor: "text-orange-600",
    },
    {
      title: "Pending",
      value: stats.pending,
      icon: Clock,
      color: "text-yellow-500",
      bgColor: "text-yellow-600",
    },
    {
      title: "Resolved",
      value: stats.resolved,
      icon: CheckCircle,
      color: "text-green-500",
      bgColor: "text-green-600",
    },
    {
      title: "Closed",
      value: stats.closed,
      icon: XCircle,
      color: "text-gray-500",
      bgColor: "text-gray-600",
    },
  ];

  if (showUrgent && stats.urgent !== undefined) {
    cards.splice(1, 0, {
      title: "Urgent",
      value: stats.urgent,
      icon: AlertCircle,
      color: "text-red-500",
      bgColor: "text-red-600",
    });
  }

  const displayCards = showUrgent ? cards : cards.filter(card => card.title !== "Closed");

  return (
    <div className={`grid gap-6 md:grid-cols-2 lg:grid-cols-${displayCards.length}`}>
      {displayCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <Icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${card.bgColor}`}>{card.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}