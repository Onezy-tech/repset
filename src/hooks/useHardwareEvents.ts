"use client";

import { useSocket } from "@/contexts/SocketContext";
import { useEffect, useState } from "react";

interface HardwareEvent {
    type: string;
    userId: string;
    userName?: string;
    timestamp?: number;
    [key: string]: any;
}

export function useHardwareEvents() {
    const { addEventListener, isBridgeOnline, isConnected, sendCommand } = useSocket();
    const [recentEvents, setRecentEvents] = useState<HardwareEvent[]>([]);

    useEffect(() => {
        const unsubscribe = addEventListener("hardware-event", (data: HardwareEvent) => {
            setRecentEvents((prev) => [data, ...prev].slice(0, 50)); // Keep last 50 events
        });

        return () => unsubscribe();
    }, [addEventListener]);

    return {
        recentEvents,
        isBridgeOnline,
        isConnected,
        sendCommand,
    };
}
