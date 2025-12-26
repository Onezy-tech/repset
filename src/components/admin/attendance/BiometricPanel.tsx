"use client";

import { Badge } from "@/components/ui/badge";
import { AnimatePresence, motion } from 'framer-motion';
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
    isModal?: boolean;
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

export default function BiometricPanel({ gymId, gymName, isModal = false }: BiometricPanelProps) {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isBridgeOnline, setIsBridgeOnline] = useState(false);
    const [logs, setLogs] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<GymUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<GymUser | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [lastEventId, setLastEventId] = useState<string | null>(null);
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
                    // Create unique event ID to prevent duplicates
                    const eventId = `${data.type}-${data.userId}-${data.timestamp || Date.now()}`;
                    const now = Date.now();

                    // Check if we've seen this exact event in the last 2 seconds
                    if (lastEventId === eventId) {
                        console.log('Duplicate event detected, skipping:', eventId);
                        return;
                    }

                    setLastEventId(eventId);
                    // Clear after 2 seconds
                    setTimeout(() => setLastEventId(null), 2000);

                    const userName = data.userName || `User ${data.userId}`;

                    switch (data.type) {
                        case "ATTENDANCE":
                            addLog(`👤 Check-in: ${userName} (ID: ${data.userId})`);
                            break;

                        case "ENROLL_FINGERPRINT_SUCCESS":
                            addLog(`✅ Fingerprint Enrolled: ${userName} (ID: ${data.userId})`);
                            // Show success notification
                            if (selectedUser && selectedUser.biometricId === parseInt(data.userId)) {
                                alert(`Success! Fingerprint registered for ${selectedUser.name}`);
                            }
                            break;

                        case "ENROLL_FACE_SUCCESS":
                            addLog(`✅ Face ID Enrolled: ${userName} (ID: ${data.userId})`);
                            // Show success notification
                            if (selectedUser && selectedUser.biometricId === parseInt(data.userId)) {
                                alert(`Success! Face ID registered for ${selectedUser.name}`);
                            }
                            break;

                        case "ENROLL_FINGERPRINT_FAILED":
                            addLog(`❌ Fingerprint Enrollment Failed: ${userName} (ID: ${data.userId})`);
                            break;

                        case "ENROLL_FACE_FAILED":
                            addLog(`❌ Face ID Enrollment Failed: ${userName} (ID: ${data.userId})`);
                            break;

                        case "UNAUTHORIZED_ACCESS":
                            addLog(`🚫 Unauthorized Access: Unknown ID ${data.userId}`);
                            break;

                        default:
                            addLog(`📡 ${data.type}: ${userName} (ID: ${data.userId})`);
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
            action: "ENROLL_FINGERPRINT",
            userId: biometricId,
            gymId: gymId,
        });
        addLog(`📝 Enrolling Fingerprint for ${selectedUser.name} (ID: ${biometricId})...`);
    };

    const handleFaceEnroll = () => {
        if (!selectedUser) return alert("Please select a user");
        if (!socket || !isBridgeOnline) return alert("Bridge is Offline");

        const biometricId =
            selectedUser.biometricId || parseInt(selectedUser.id.slice(-6), 36);

        socket.emit("cloud-command", {
            action: "ENROLL_FACE",
            userId: biometricId,
            gymId: gymId,
        });
        addLog(`📝 Enrolling Face ID for ${selectedUser.name} (ID: ${biometricId})...`);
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
        <div className={`grid grid-cols-1 gap-6 ${isModal ? 'lg:grid-cols-2' : 'xl:grid-cols-3'}`}>
            {/* Left Section - Biometric Control */}
            <div className={`space-y-6 ${isModal ? '' : 'xl:col-span-2'}`}>
                {/* Search & Enroll Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 shadow-2xl"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/30">
                            <Fingerprint className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                            <h2 className="text-xl font-bold text-white">Biometric Control</h2>
                            <p className="text-gray-400 text-sm">{gymName}</p>
                        </div>
                        <Badge
                            variant={isBridgeOnline ? "success" : "destructive"}
                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs"
                        >
                            {isBridgeOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                            {isBridgeOnline ? "Connected" : "Disconnected"}
                        </Badge>
                    </div>

                    {/* Search Bar */}
                    <div className="relative mb-6">
                        <div className="relative flex items-center">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
                                <Search className="h-4 w-4 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    if (selectedUser) setSelectedUser(null);
                                }}
                                onFocus={() => {
                                    if (searchResults.length > 0) setShowResults(true);
                                }}
                                onBlur={() => {
                                    // Delay to allow click on dropdown items
                                    setTimeout(() => setShowResults(false), 200);
                                }}
                                disabled={!isBridgeOnline}
                                placeholder="Search member by name, email, or phone..."
                                className="w-full pl-11 pr-11 py-3.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {searchQuery && !isSearching && (
                                <button
                                    onClick={handleClearSelection}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors p-0.5 hover:bg-gray-700/50 rounded flex items-center justify-center"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                            {isSearching && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-500 border-t-transparent"></div>
                                </div>
                            )}
                        </div>

                        {/* Dropdown */}
                        <AnimatePresence>
                            {showResults && searchResults.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="absolute z-50 w-full mt-2 bg-gray-800/95 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl overflow-hidden max-h-80"
                                >
                                    <div className="overflow-y-auto max-h-80 custom-scrollbar">
                                        {searchResults.map((user) => (
                                            <button
                                                key={user.id}
                                                onClick={() => handleSelectUser(user)}
                                                className="w-full flex items-center gap-3 p-3.5 hover:bg-gray-700/60 transition-all border-b border-gray-700/30 last:border-0 text-left group"
                                            >
                                                {user.imageUrl ? (
                                                    <img
                                                        src={user.imageUrl}
                                                        alt={user.name}
                                                        className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-700/50 group-hover:ring-red-500/30 transition-all"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center ring-2 ring-gray-700/50 group-hover:ring-red-500/30 transition-all">
                                                        <User className="h-6 w-6 text-gray-400" />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <p className="text-sm font-semibold text-white truncate group-hover:text-red-400 transition-colors">{user.name}</p>
                                                        <span
                                                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getUserTypeBadgeColor(user.userType)}`}
                                                        >
                                                            {getUserTypeIcon(user.userType)}
                                                            {user.userType}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                                                </div>
                                                {user.biometricId && (
                                                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                                                        <Fingerprint className="h-4 w-4 text-blue-400" />
                                                        <span className="text-xs font-mono text-blue-400">{user.biometricId}</span>
                                                    </div>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                            {showResults && searchResults.length === 0 && searchQuery.length >= 2 && !isSearching && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="absolute z-50 w-full mt-2 bg-gray-800/95 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl p-6 text-center"
                                >
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-12 h-12 rounded-full bg-gray-700/50 flex items-center justify-center">
                                            <Search className="h-6 w-6 text-gray-500" />
                                        </div>
                                        <p className="text-sm font-medium text-gray-400">No users found</p>
                                        <p className="text-xs text-gray-500">Try a different search term</p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Selected User Info */}
                    {selectedUser && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 mb-6"
                        >
                            <div className="flex items-center gap-4">
                                {selectedUser.imageUrl ? (
                                    <img
                                        src={selectedUser.imageUrl}
                                        alt={selectedUser.name}
                                        className="w-16 h-16 rounded-full object-cover border-2 border-red-500/30"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center border-2 border-red-500/30">
                                        <User className="h-8 w-8 text-white" />
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="text-white font-bold text-lg truncate">{selectedUser.name}</h3>
                                        <span
                                            className={`flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold border ${getUserTypeBadgeColor(selectedUser.userType)}`}
                                        >
                                            {getUserTypeIcon(selectedUser.userType)}
                                            {selectedUser.userType}
                                        </span>
                                    </div>
                                    <p className="text-gray-400 text-sm truncate">{selectedUser.email}</p>
                                    {selectedUser.biometricId && (
                                        <div className="flex gap-2 mt-2">
                                            <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full border border-blue-500/30">
                                                <Fingerprint className="inline h-3 w-3 mr-1" />
                                                ID: {selectedUser.biometricId}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Enrollment Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleEnroll}
                            disabled={!isBridgeOnline || !selectedUser}
                            className={`p-4 rounded-xl border transition-all ${!selectedUser || !isBridgeOnline
                                ? 'bg-gray-800/30 border-gray-700/30 text-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20 border-blue-500/30 text-blue-400 hover:from-blue-500/30 hover:to-blue-600/30'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                                    <Fingerprint className="h-5 w-5" />
                                </div>
                                <span className="font-bold text-sm">
                                    Enroll Fingerprint
                                </span>
                            </div>
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleFaceEnroll}
                            disabled={!isBridgeOnline || !selectedUser}
                            className={`p-4 rounded-xl border transition-all ${!selectedUser || !isBridgeOnline
                                ? 'bg-gray-800/30 border-gray-700/30 text-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-br from-purple-500/20 to-purple-600/20 border-purple-500/30 text-purple-400 hover:from-purple-500/30 hover:to-purple-600/30'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                                    <User className="h-5 w-5" />
                                </div>
                                <span className="font-bold text-sm">
                                    Enroll Face ID
                                </span>
                            </div>
                        </motion.button>
                    </div>
                </motion.div>

                {/* Gate Control Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 shadow-2xl"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/30">
                            <Lock className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Gate Control</h2>
                            <p className="text-gray-400 text-sm">Manual gate access control</p>
                        </div>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleUnlock}
                        disabled={!isBridgeOnline}
                        className={`w-full p-6 rounded-xl transition-all shadow-lg ${isBridgeOnline
                            ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-green-500/30'
                            : 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        <div className="flex items-center justify-center gap-3">
                            <Lock className="h-6 w-6" />
                            <span className="text-xl font-bold">{isBridgeOnline ? "Unlock Gate" : "Bridge Offline"}</span>
                        </div>
                    </motion.button>
                </motion.div>
            </div>

            {/* Right Section - Activity Log */}
            <div className={isModal ? '' : 'xl:col-span-1'}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 shadow-2xl h-full"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                            <Activity className="h-5 w-5 text-white animate-pulse" />
                        </div>
                        <div className="flex-1">
                            <h2 className="text-xl font-bold text-white">Activity Log</h2>
                            <p className="text-gray-400 text-sm">Live system events</p>
                        </div>
                        {logs.length > 0 && (
                            <button
                                onClick={() => setLogs([])}
                                className="text-xs text-gray-400 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-gray-800/50"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    <div className={`bg-black/30 rounded-xl p-3 overflow-y-auto font-mono text-xs custom-scrollbar ${isModal ? 'max-h-[400px]' : 'max-h-[600px]'}`}>
                        {logs.length === 0 ? (
                            <div className="flex items-center justify-center py-12 text-gray-500">
                                <div className="text-center">
                                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-30" />
                                    <p className="text-sm">No activity yet</p>
                                </div>
                            </div>
                        ) : (
                            logs.map((log, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="mb-2 flex items-start gap-2 py-1.5 px-2 rounded hover:bg-gray-800/40 transition-colors"
                                >
                                    <span className="text-orange-400 text-[10px] mt-0.5">●</span>
                                    <span className="text-gray-300 leading-relaxed flex-1 text-[11px]">{log}</span>
                                </motion.div>
                            ))
                        )}
                        <div ref={logsEndRef} />
                    </div>
                </motion.div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(0, 0, 0, 0.2);
                    border-radius: 3px;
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
