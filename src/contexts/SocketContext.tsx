"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Socket, io } from "socket.io-client";

interface HardwareEvent {
    type: string;
    userId: string;
    userName?: string;
    timestamp?: number;
    [key: string]: any;
}

interface SocketContextType {
    socket: Socket | null;
    isBridgeOnline: boolean;
    isConnected: boolean;
    sendCommand: (action: string, data?: any) => void;
    addEventListener: (event: string, handler: (data: any) => void) => () => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children, gymId }: { children: React.ReactNode; gymId: string }) {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isBridgeOnline, setIsBridgeOnline] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const eventHandlersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map());

    useEffect(() => {
        let socketInstance: Socket | null = null;

        const initializeSocket = async () => {
            try {
                // Fetch socket auth config from secure API endpoint
                const response = await fetch("/api/socket/auth", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ gymId }),
                });

                if (!response.ok) {
                    const error = await response.json();
                    console.error("Socket auth error:", error.error || "Failed to authenticate");
                    return;
                }

                const { socketUrl, auth } = await response.json();

                if (!socketUrl) {
                    console.error("Socket server URL not configured");
                    return;
                }

                // Initialize socket with server-provided auth
                socketInstance = io(socketUrl, {
                    auth,
                    reconnectionAttempts: 5,
                    reconnectionDelay: 1000,
                });

                socketInstance.on("connect", () => {
                    console.log("✅ Connected to Traffic Control Server");
                    setIsConnected(true);
                });

                socketInstance.on("disconnect", () => {
                    console.log("❌ Disconnected from Traffic Control Server");
                    setIsConnected(false);
                    setIsBridgeOnline(false);
                });

                socketInstance.on("connect_error", (err) => {
                    console.error("Connection Error:", err.message);
                    setIsConnected(false);
                });

                socketInstance.on("bridge-status", (data) => {
                    const online = data.status === "ONLINE";
                    setIsBridgeOnline(online);
                    console.log(`📡 Bridge Status: ${data.status}`);

                    // Notify all registered handlers
                    const handlers = eventHandlersRef.current.get("bridge-status");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                socketInstance.on("hardware-event", (data: HardwareEvent) => {
                    console.log("Hardware event received:", data);

                    // Notify all registered handlers
                    const handlers = eventHandlersRef.current.get("hardware-event");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                // Listen for command acknowledgments
                socketInstance.on("command-sent", (data) => {
                    console.log("Command sent:", data);
                    const handlers = eventHandlersRef.current.get("command-sent");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                // Listen for command errors
                socketInstance.on("command-error", (data) => {
                    console.error("Command error:", data);
                    const handlers = eventHandlersRef.current.get("command-error");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                // Listen for command timeouts
                socketInstance.on("command-timeout", (data) => {
                    console.error("Command timeout:", data);
                    const handlers = eventHandlersRef.current.get("command-timeout");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                // Listen for event acknowledgments
                socketInstance.on("event-received", (data) => {
                    console.log("Event received acknowledgment:", data);
                });

                // Listen for system warnings
                socketInstance.on("system-warning", (data) => {
                    console.warn("System warning:", data);
                    const handlers = eventHandlersRef.current.get("system-warning");
                    if (handlers) {
                        handlers.forEach(handler => handler(data));
                    }
                });

                setSocket(socketInstance);
            } catch (error) {
                console.error("Socket initialization error:", error instanceof Error ? error.message : "Unknown error");
            }
        };

        initializeSocket();

        return () => {
            if (socketInstance) {
                socketInstance.disconnect();
            }
            eventHandlersRef.current.clear();
        };
    }, [gymId]);

    const sendCommand = useCallback((action: string, data?: any) => {
        if (!socket || !isConnected) {
            console.warn("Cannot send command: Socket not connected");
            return;
        }

        // Generate unique commandId for tracking
        const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

        const command = {
            action,
            commandId,
            gymId,
            ...data,
        };

        console.log("Sending command:", command);
        socket.emit("cloud-command", command);

        // Return commandId for tracking
        return commandId;
    }, [socket, isConnected, gymId]);

    const addEventListener = useCallback((event: string, handler: (data: any) => void) => {
        if (!eventHandlersRef.current.has(event)) {
            eventHandlersRef.current.set(event, new Set());
        }
        eventHandlersRef.current.get(event)!.add(handler);

        // Return cleanup function
        return () => {
            const handlers = eventHandlersRef.current.get(event);
            if (handlers) {
                handlers.delete(handler);
                if (handlers.size === 0) {
                    eventHandlersRef.current.delete(event);
                }
            }
        };
    }, []);

    return (
        <SocketContext.Provider value={{ socket, isBridgeOnline, isConnected, sendCommand, addEventListener }}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error("useSocket must be used within a SocketProvider");
    }
    return context;
}
