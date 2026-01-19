"use client";

import { Badge } from "@/components/ui/badge";
import { useSocket } from "@/contexts/SocketContext";
import { api } from "@/trpc/provider";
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

interface BiometricPanelProps {
    gymId: string;
    gymName: string;
    isModal?: boolean;
    preSelectedUserId?: string | null;
}

interface GymUser {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    imageUrl: string | null;
    biometricId: string | null;
    userType: "MEMBER" | "STAFF" | "ADMIN";
    roles: string[];
    employeeId?: string;
    roleType?: string;
}

export default function BiometricPanel({ gymId, gymName, isModal = false, preSelectedUserId }: BiometricPanelProps) {
    const { isBridgeOnline, isConnected, sendCommand, addEventListener } = useSocket();
    const [logs, setLogs] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<GymUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<GymUser | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [lastEventId, setLastEventId] = useState<string | null>(null);
    const logsEndRef = useRef<HTMLDivElement>(null);
    const searchTimeoutRef = useRef<NodeJS.Timeout>();

    // Fetch all members for pre-selection
    const { data: membersData } = api.gym.members.getMembers.useQuery(
        {
            gymId,
            limit: 100,
        },
        {
            enabled: !!gymId && !!preSelectedUserId,
        }
    );

    // Fetch all staff for pre-selection
    const { data: staffData } = api.gym.staff.getStaff.useQuery(
        {
            gymId,
            limit: 100,
        },
        {
            enabled: !!gymId && !!preSelectedUserId,
        }
    );

    // Search members using tRPC
    const { data: searchMembersData, isLoading: isSearchMembersLoading } = api.gym.members.getMembers.useQuery(
        {
            gymId,
            search: searchQuery,
            limit: 20,
        },
        {
            enabled: !!gymId && searchQuery.length >= 2 && !selectedUser,
        }
    );

    // Search staff using tRPC
    const { data: searchStaffData, isLoading: isSearchStaffLoading } = api.gym.staff.getStaff.useQuery(
        {
            gymId,
            search: searchQuery,
            limit: 20,
        },
        {
            enabled: !!gymId && searchQuery.length >= 2 && !selectedUser,
        }
    );

    console.log("searchResults", searchResults)

    useEffect(() => {
        // Add log for connection status
        if (isConnected) {
            addLog("✅ Connected to Traffic Control Server");
        }

        // Subscribe to hardware events
        const unsubscribeHardware = addEventListener("hardware-event", (data: any) => {
            // Create unique event ID to prevent duplicates
            const eventId = `${data.type}-${data.userId}-${data.timestamp || Date.now()}`;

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

                case "ENROLLMENT_SUCCESS":
                case "ENROLL_FINGERPRINT_SUCCESS":
                    addLog(`✅ Fingerprint Enrolled: ${userName} (ID: ${data.userId})`);
                    // Show success notification
                    if (selectedUser && selectedUser.biometricId === data.userId) {
                        alert(`Success! Fingerprint registered for ${selectedUser.name}`);
                    }
                    break;

                case "ENROLL_FACE_SUCCESS":
                    addLog(`✅ Face ID Enrolled: ${userName} (ID: ${data.userId})`);
                    // Show success notification
                    if (selectedUser && selectedUser.biometricId === data.userId) {
                        alert(`Success! Face ID registered for ${selectedUser.name}`);
                    }
                    break;

                case "ENROLLMENT_FAILED":
                case "ENROLL_FINGERPRINT_FAILED":
                    addLog(`❌ Fingerprint Enrollment Failed: ${userName} (ID: ${data.userId}) - ${data.error || 'Unknown error'}`);
                    break;

                case "ENROLL_FACE_FAILED":
                    addLog(`❌ Face ID Enrollment Failed: ${userName} (ID: ${data.userId}) - ${data.error || 'Unknown error'}`);
                    break;

                case "UNAUTHORIZED_ACCESS":
                    addLog(`🚫 Unauthorized Access: Unknown ID ${data.userId}`);
                    break;

                case "DOOR_UNLOCKED":
                    addLog(`🔓 Door Unlocked Successfully`);
                    break;

                case "DOOR_LOCKED":
                    addLog(`🔒 Door Locked Successfully`);
                    break;

                case "DEVICE_STATUS":
                    addLog(`📊 Device Status: ${data.status?.online ? 'Online' : 'Offline'} - Enrolled: ${data.status?.enrolledCount || 0}`);
                    break;

                default:
                    addLog(`📡 ${data.type}: ${userName} (ID: ${data.userId})`);
            }
        });

        // Subscribe to command acknowledgments
        const unsubscribeCommandSent = addEventListener("command-sent", (data: any) => {
            addLog(`✓ Command acknowledged: ${data.action} (ID: ${data.commandId})`);
        });

        // Subscribe to command errors
        const unsubscribeCommandError = addEventListener("command-error", (data: any) => {
            addLog(`❌ Command failed: ${data.error} (ID: ${data.commandId})`);
        });

        // Subscribe to command timeouts
        const unsubscribeCommandTimeout = addEventListener("command-timeout", (data: any) => {
            addLog(`⏱️ Command timeout: ${data.error} (ID: ${data.commandId})`);
        });

        return () => {
            unsubscribeHardware();
            unsubscribeCommandSent();
            unsubscribeCommandError();
            unsubscribeCommandTimeout();
        };
    }, [addEventListener, isConnected, selectedUser, lastEventId]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    // Pre-select user if preSelectedUserId is provided
    useEffect(() => {
        if (preSelectedUserId && !selectedUser) {
            // Check in members first
            if (membersData?.data?.members) {
                const member = membersData.data.members.find((m: any) => m.id === preSelectedUserId);
                if (member) {
                    const memberAny = member as any;
                    const user: GymUser = {
                        id: memberAny.id,
                        name: memberAny.user?.name || 'Unknown',
                        email: memberAny.user?.email || '',
                        phone: memberAny.user?.phone || null,
                        imageUrl: memberAny.user?.imageUrl || null,
                        biometricId: memberAny.biometricId || null,
                        userType: "MEMBER",
                        roles: [],
                    };
                    setSelectedUser(user);
                    // Don't set search query for pre-selected users
                    addLog(`👤 Pre-selected member: ${user.name}`);
                    return;
                }
            }

            // Check in staff if not found in members
            if (staffData?.data?.staff) {
                const staff = staffData.data.staff.find((s: any) => s.userId === preSelectedUserId);
                if (staff) {
                    const staffAny = staff as any;
                    const user: GymUser = {
                        id: staffAny.userId,
                        name: staffAny.user?.name || 'Unknown',
                        email: staffAny.user?.email || '',
                        phone: staffAny.user?.phone || null,
                        imageUrl: staffAny.user?.imageUrl || null,
                        biometricId: staffAny.user?.staffProfile?.biometricId || null,
                        userType: staffAny.role === "ADMIN" ? "ADMIN" : "STAFF",
                        roles: [staffAny.role],
                        employeeId: staffAny.user?.staffProfile?.employeeId,
                        roleType: staffAny.user?.staffProfile?.roleType,
                    };
                    setSelectedUser(user);
                    // Don't set search query for pre-selected users
                    addLog(`👤 Pre-selected staff: ${user.name}`);
                }
            }
        }
    }, [preSelectedUserId, membersData, staffData, selectedUser]);

    // Update search results from tRPC queries (both members and staff)
    useEffect(() => {
        const users: GymUser[] = [];

        // Add members to search results
        if (searchMembersData?.data?.members) {
            const memberUsers: GymUser[] = searchMembersData.data.members.map((member: any) => ({
                id: member.id,
                name: member.user?.name || 'Unknown',
                email: member.user?.email || '',
                phone: member.user?.phone || null,
                imageUrl: member.user?.imageUrl || null,
                biometricId: member.biometricId || null,
                userType: "MEMBER",
                roles: [],
            }));
            users.push(...memberUsers);
        }

        // Add staff to search results
        if (searchStaffData?.data?.staff) {
            const staffUsers: GymUser[] = searchStaffData.data.staff.map((staff: any) => ({
                id: staff.userId,
                name: staff.user?.name || 'Unknown',
                email: staff.user?.email || '',
                phone: staff.user?.phone || null,
                imageUrl: staff.user?.imageUrl || null,
                biometricId: staff.user?.staffProfile?.biometricId || null,
                userType: staff.role === "ADMIN" ? "ADMIN" : "STAFF",
                roles: [staff.role],
                employeeId: staff.user?.staffProfile?.employeeId,
                roleType: staff.user?.staffProfile?.roleType,
            }));
            users.push(...staffUsers);
        }

        if (users.length > 0) {
            setSearchResults(users);
            setShowResults(true);
            setIsSearching(false);
        } else if (searchQuery.length < 2) {
            setSearchResults([]);
            setShowResults(false);
        }
    }, [searchMembersData, searchStaffData, searchQuery]);

    // Set searching state
    useEffect(() => {
        if (searchQuery.length >= 2) {
            setIsSearching(isSearchMembersLoading || isSearchStaffLoading);
        }
    }, [isSearchMembersLoading, isSearchStaffLoading, searchQuery]);

    const addLog = (msg: string) => {
        const time = new Date().toLocaleTimeString();
        setLogs((prev) => [`[${time}] ${msg}`, ...prev].slice(0, 50));
    };

    const handleUnlock = () => {
        if (!isBridgeOnline) return alert("Bridge is Offline");

        const commandId = sendCommand("UNLOCK_DOOR", { duration: 5000 });
        addLog(`🔓 Sent Unlock Command (ID: ${commandId})`);
    };

    const handleEnroll = () => {
        if (!selectedUser) return alert("Please select a user");
        if (!isBridgeOnline) return alert("Bridge is Offline");

        const commandId = sendCommand("ENROLL_FINGERPRINT", {
            userId: selectedUser.id
        });
        addLog(`📝 Enrolling Fingerprint for ${selectedUser.name} (User ID: ${selectedUser.id}, Command: ${commandId})...`);
    };

    const handleFaceEnroll = () => {
        if (!selectedUser) return alert("Please select a user");
        if (!isBridgeOnline) return alert("Bridge is Offline");

        const commandId = sendCommand("ENROLL_FACE", {
            userId: selectedUser.id
        });
        addLog(`📝 Enrolling Face ID for ${selectedUser.name} (User ID: ${selectedUser.id}, Command: ${commandId})...`);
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
                                placeholder="Search member or staff by name, email, or phone..."
                                className="w-full pl-11 pr-11 py-3.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {searchQuery && !isSearching && (
                                <button
                                    onClick={handleClearSelection}
                                    className="absolute right-4 top[30%] -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors p-0.5 hover:bg-gray-700/50 rounded flex items-center justify-center"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                            {isSearching && (
                                <div className="absolute right-4 top-[30%] -translate-y-1/2 flex items-center justify-center">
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
                                    className="absolute z-[99] w-full mt-2 bg-gray-800/95 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl overflow-hidden max-h-80"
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
                                    className="absolute z-[99] w-full mt-2 bg-gray-800/95 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl p-6 text-center"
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
