"use client";

import { Badge } from "@/components/ui/badge";
import {
    Activity,
    Fingerprint,
    Lock,
    Search,
    Shield,
    User,
    Users,
    Wifi,
    WifiOff,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Socket, io } from "socket.io-client";

interface BiometricPanelProps {
    gymId: string;
    gymName: string;
}

interface GymUser {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    imageUrl: string | null;
    biometricId: number | null;
    userType: "MEMBER" | "STAFF" | "ADMIN";
    roles: string[];
    employeeId?: string;
    roleType?: string;
}

export default function BiometricPanel({ gymId, gymName }: BiometricPanelProps) {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isBridgeOnline, setIsBridgeOnline] = useState(false);
    const [logs, setLogs] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<GymUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<GymUser | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const logsEndRef = useRef<HTMLDivElement>(null);
    const searchTimeoutRef = useRef<NodeJS.Timeout>();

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
                    addLog(`❌ Auth Error: ${error.error || "Failed to authenticate"}`);
                    return;
                }

                const { socketUrl, auth } = await response.json();

                if (!socketUrl) {
                    addLog("❌ Socket server URL not configured");
                    return;
                }

                // Initialize socket with server-provided auth
                socketInstance = io(socketUrl, {
                    auth,
                    reconnectionAttempts: 5,
                });

                socketInstance.on("connect", () => {
                    addLog("✅ Connected to Traffic Control Server");
                });

                socketInstance.on("connect_error", (err) => {
                    addLog(`❌ Connection Error: ${err.message}`);
                });

                socketInstance.on("bridge-status", (data) => {
                    const online = data.status === "ONLINE";
                    setIsBridgeOnline(online);
                    addLog(`📡 Bridge Status: ${data.status}`);
                });

                socketInstance.on("hardware-event", (data) => {
                    if (data.type === "ATTENDANCE") {
                        addLog(`👤 User ${data.userId} Scanned Finger`);
                    }
                    if (data.type === "ENROLL_SUCCESS") {
                        addLog(`✅ Enrollment Successful for ID: ${data.userId}`);
                        alert(`Success! Fingerprint registered for User ID ${data.userId}`);
                    }
                });

                setSocket(socketInstance);
            } catch (error) {
                addLog(`❌ Initialization Error: ${error instanceof Error ? error.message : "Unknown error"}`);
            }
        };

        initializeSocket();

        return () => {
            if (socketInstance) {
                socketInstance.disconnect();
            }
        };
    }, [gymId]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    useEffect(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        if (searchQuery.length < 2) {
            setSearchResults([]);
            setShowResults(false);
            return;
        }

        setIsSearching(true);
        searchTimeoutRef.current = setTimeout(async () => {
            try {
                const response = await fetch(
                    `/api/gyms/${gymId}/members/search?q=${encodeURIComponent(searchQuery)}`
                );
                const data = await response.json();
                setSearchResults(data.users || []);
                setShowResults(true);
            } catch (error) {
                console.error("Search error:", error);
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchQuery, gymId]);

    const addLog = (msg: string) => {
        const time = new Date().toLocaleTimeString();
        setLogs((prev) => [`[${time}] ${msg}`, ...prev].slice(0, 50));
    };

    const handleUnlock = () => {
        if (!socket || !isBridgeOnline) return alert("Bridge is Offline");

        socket.emit("cloud-command", {
            action: "UNLOCK",
            userId: "ADMIN_OVERRIDE",
        });
        addLog("🔓 Sent Unlock Command");
    };

    const handleEnroll = () => {
        if (!selectedUser) return alert("Please select a user");
        if (!socket || !isBridgeOnline) return alert("Bridge is Offline");

        const biometricId =
            selectedUser.biometricId || parseInt(selectedUser.id.slice(-6), 36);

        socket.emit("cloud-command", {
            action: "REGISTER",
            userId: biometricId,
        });
        addLog(`📝 Enrolling ${selectedUser.name} (ID: ${biometricId})...`);
    };

    const handleSelectUser = (user: GymUser) => {
        setSelectedUser(user);
        setSearchQuery(user.name);
        setShowResults(false);
    };

    const handleClearSelection = () => {
        setSelectedUser(null);
        setSearchQuery("");
        setSearchResults([]);
    };

    const getUserTypeIcon = (userType: string) => {
        switch (userType) {
            case "ADMIN":
                return <Shield className="h-3 w-3" />;
            case "STAFF":
                return <Users className="h-3 w-3" />;
            default:
                return <User className="h-3 w-3" />;
        }
    };

    const getUserTypeBadgeColor = (userType: string) => {
        switch (userType) {
            case "ADMIN":
                return "bg-purple-500/20 text-purple-400 border-purple-500/30";
            case "STAFF":
                return "bg-blue-500/20 text-blue-400 border-blue-500/30";
            default:
                return "bg-green-500/20 text-green-400 border-green-500/30";
        }
    };

    return (
        <div className="w-full bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl shadow-lg overflow-hidden">
            {/* HEADER */}
            <div className="px-5 py-3 border-b border-gray-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-gradient-to-br from-red-500/20 to-red-600/20 border border-red-500/30 rounded-lg">
                        <Fingerprint className="h-4 w-4 text-red-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Biometric Control</h3>
                        <p className="text-xs text-gray-400">{gymName}</p>
                    </div>
                </div>

                <Badge
                    variant={isBridgeOnline ? "success" : "destructive"}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs"
                >
                    {isBridgeOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                    {isBridgeOnline ? "Connected" : "Disconnected"}
                </Badge>
            </div>

            <div className="p-5">
                {/* ACTIONS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    {/* Unlock Door */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-red-500/10 rounded-md">
                                <Lock className="h-3.5 w-3.5 text-red-400" />
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-white">Remote Access</h4>
                                <p className="text-xs text-gray-400">Unlock door remotely</p>
                            </div>
                        </div>
                        <button
                            onClick={handleUnlock}
                            disabled={!isBridgeOnline}
                            className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${isBridgeOnline
                                ? "bg-red-600 hover:bg-red-700 text-white shadow-sm hover:shadow-md active:scale-[0.98]"
                                : "bg-gray-700/50 text-gray-500 cursor-not-allowed"
                                }`}
                        >
                            <Lock className="h-4 w-4" />
                            {isBridgeOnline ? "Unlock Door" : "Bridge Offline"}
                        </button>
                    </div>

                    {/* Enroll Fingerprint */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-blue-500/10 rounded-md">
                                <Fingerprint className="h-3.5 w-3.5 text-blue-400" />
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-white">Fingerprint Enrollment</h4>
                                <p className="text-xs text-gray-400">Register biometric data</p>
                            </div>
                        </div>

                        {/* Search */}
                        <div className="relative mb-2">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500" />
                                <input
                                    placeholder="Search name, email, phone..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        if (selectedUser) setSelectedUser(null);
                                    }}
                                    onFocus={() => {
                                        if (searchResults.length > 0) setShowResults(true);
                                    }}
                                    disabled={!isBridgeOnline}
                                    className="w-full pl-9 pr-9 py-2 text-xs bg-gray-900/50 border border-gray-700/50 rounded-lg text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all disabled:opacity-50"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={handleClearSelection}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                                {isSearching && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-blue-500 border-t-transparent"></div>
                                    </div>
                                )}
                            </div>

                            {/* Results */}
                            {showResults && searchResults.length > 0 && (
                                <div className="absolute z-50 w-full mt-1.5 bg-gray-900 border border-gray-700/50 rounded-lg shadow-xl max-h-48 overflow-y-auto custom-scrollbar">
                                    {searchResults.map((user) => (
                                        <button
                                            key={user.id}
                                            onClick={() => handleSelectUser(user)}
                                            className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-gray-800/60 transition-colors border-b border-gray-800/50 last:border-0 text-left"
                                        >
                                            {user.imageUrl ? (
                                                <img
                                                    src={user.imageUrl}
                                                    alt={user.name}
                                                    className="h-8 w-8 rounded-full object-cover ring-2 ring-gray-700"
                                                />
                                            ) : (
                                                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center ring-2 ring-gray-700">
                                                    <User className="h-4 w-4 text-gray-400" />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-1.5 mb-0.5">
                                                    <p className="text-xs font-medium text-white truncate">
                                                        {user.name}
                                                    </p>
                                                    <span
                                                        className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold border ${getUserTypeBadgeColor(
                                                            user.userType
                                                        )}`}
                                                    >
                                                        {getUserTypeIcon(user.userType)}
                                                        {user.userType}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-gray-400 truncate">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {showResults &&
                                searchResults.length === 0 &&
                                searchQuery.length >= 2 &&
                                !isSearching && (
                                    <div className="absolute z-50 w-full mt-1.5 bg-gray-900 border border-gray-700/50 rounded-lg shadow-xl p-3 text-center">
                                        <p className="text-xs text-gray-400">No users found</p>
                                    </div>
                                )}
                        </div>

                        {/* Selected */}
                        {selectedUser && (
                            <div className="mb-2 p-2.5 bg-gray-900/50 border border-gray-700/50 rounded-lg">
                                <div className="flex items-center gap-2.5">
                                    {selectedUser.imageUrl ? (
                                        <img
                                            src={selectedUser.imageUrl}
                                            alt={selectedUser.name}
                                            className="h-8 w-8 rounded-full object-cover ring-2 ring-blue-500/30"
                                        />
                                    ) : (
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center ring-2 ring-blue-500/30">
                                            <User className="h-4 w-4 text-white" />
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <p className="text-xs font-medium text-white truncate">
                                                {selectedUser.name}
                                            </p>
                                            <span
                                                className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold border ${getUserTypeBadgeColor(
                                                    selectedUser.userType
                                                )}`}
                                            >
                                                {getUserTypeIcon(selectedUser.userType)}
                                                {selectedUser.userType}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-gray-400 truncate">{selectedUser.email}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <button
                            onClick={handleEnroll}
                            disabled={!isBridgeOnline || !selectedUser}
                            className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${isBridgeOnline && selectedUser
                                ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md active:scale-[0.98]"
                                : "bg-gray-700/50 text-gray-500 cursor-not-allowed"
                                }`}
                        >
                            <Fingerprint className="h-4 w-4" />
                            {!isBridgeOnline ? "Bridge Offline" : selectedUser ? "Start Enrollment" : "Select User First"}
                        </button>
                    </div>
                </div>

                {/* ACTIVITY LOG */}
                <div className="bg-gray-800/40 border border-gray-700/50 rounded-lg overflow-hidden">
                    <div className="bg-gray-900/60 px-3 py-2 flex items-center justify-between border-b border-gray-700/50">
                        <div className="flex items-center gap-2">
                            <Activity className="h-3 w-3 text-red-400 animate-pulse" />
                            <span className="text-xs font-medium text-gray-300">
                                Activity Log
                            </span>
                            {logs.length > 0 && (
                                <span className="text-xs text-gray-500">({logs.length})</span>
                            )}
                        </div>
                        {logs.length > 0 && (
                            <button
                                onClick={() => setLogs([])}
                                className="text-xs text-gray-400 hover:text-red-400 transition-colors"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                    <div className="bg-black/30 p-2.5 max-h-52 overflow-y-auto font-mono text-xs custom-scrollbar">
                        {logs.length === 0 ? (
                            <div className="flex items-center justify-center py-6 text-gray-500">
                                <div className="text-center">
                                    <Activity className="h-5 w-5 mx-auto mb-1.5 opacity-30" />
                                    <p className="text-xs">No activity yet</p>
                                </div>
                            </div>
                        ) : (
                            logs.map((log, i) => (
                                <div
                                    key={i}
                                    className="mb-1 flex items-start gap-1.5 py-0.5 px-1.5 rounded hover:bg-gray-800/40 transition-colors"
                                >
                                    <span className="text-red-400 text-[10px] mt-0.5">●</span>
                                    <span className="text-gray-300 leading-relaxed flex-1 text-[11px]">{log}</span>
                                </div>
                            ))
                        )}
                        <div ref={logsEndRef} />
                    </div>
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 5px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(0, 0, 0, 0.2);
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(239, 68, 68, 0.3);
                    border-radius: 3px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(239, 68, 68, 0.5);
                }
            `}</style>
        </div>
    );
}
