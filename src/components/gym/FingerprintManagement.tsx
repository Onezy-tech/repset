"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Fingerprint,
  Search,
  UserPlus,
  Trash2,
  Eye,
  AlertCircle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

interface FingerprintEnrollment {
  id: string;
  externalUserId: string;
  fingerIndex: number;
  quality?: number;
  enrolledAt: string;
  lastUsedAt?: string;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  hasFingerprints: boolean;
  fingerprintEnrollments: FingerprintEnrollment[];
}

interface BridgeDevice {
  id: string;
  deviceId: string;
  hostname: string;
  status: string;
}

interface FingerprintManagementProps {
  gymId: string;
  bridgeDevices: BridgeDevice[];
}

const fingerNames = [
  "Left Thumb",
  "Left Index",
  "Left Middle",
  "Left Ring",
  "Left Pinky",
  "Right Thumb",
  "Right Index",
  "Right Middle",
  "Right Ring",
  "Right Pinky",
];

export default function FingerprintManagement({
  gymId,
  bridgeDevices,
}: FingerprintManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [enrollments, setEnrollments] = useState<FingerprintEnrollment[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [enrollmentMode, setEnrollmentMode] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [enrollmentStep, setEnrollmentStep] = useState<
    "select-user" | "scan-finger" | "complete"
  >("select-user");
  const [deviceCredentials, setDeviceCredentials] = useState<{
    deviceId: string;
    deviceKey: string;
  } | null>(null);

  // Get available bridge devices
  const availableDevices = bridgeDevices.filter(
    (device) => device.status === "ONLINE" || device.status === "PAIRED"
  );

  useEffect(() => {
    if (selectedDevice) {
      loadDeviceCredentials();
    }
  }, [selectedDevice, gymId]);

  useEffect(() => {
    if (deviceCredentials) {
      loadUsers();
      loadEnrollments();
    }
  }, [deviceCredentials]);

  const loadDeviceCredentials = async () => {
    if (!selectedDevice) return;

    try {
      // For simulator devices, get credentials from simulator endpoint
      const device = bridgeDevices.find(d => d.deviceId === selectedDevice);
      if (device && selectedDevice.includes('simulator')) {
        const response = await fetch(`/api/v1/devices/simulator/${selectedDevice}`);
        if (response.ok) {
          const data = await response.json();
          // Extract device key from sample events
          const sampleEvent = data.device.sample_events[0];
          if (sampleEvent && sampleEvent.sample_payload.device_key) {
            setDeviceCredentials({
              deviceId: selectedDevice,
              deviceKey: sampleEvent.sample_payload.device_key
            });
          } else {
            toast.error('Failed to get simulator credentials');
            setDeviceCredentials(null);
          }
        } else {
          toast.error('Failed to get simulator info');
          setDeviceCredentials(null);
        }
      } else {
        // For physical devices, use the credentials endpoint (if it exists)
        const response = await fetch('/api/v1/devices/credentials', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            deviceId: selectedDevice,
            gymId: gymId
          }),
        });

        if (response.ok) {
          const data = await response.json();
          setDeviceCredentials(data.credentials);
        } else {
          // Fallback: assume device credentials are available
          setDeviceCredentials({
            deviceId: selectedDevice,
            deviceKey: `${selectedDevice}_key`
          });
        }
      }
    } catch (error) {
      console.error('Error loading device credentials:', error);
      toast.error('Failed to load device credentials');
      setDeviceCredentials(null);
    }
  };

  const loadUsers = async () => {
    if (!deviceCredentials) return;

    setLoading(true);
    try {
      const response = await fetch(
        `/api/v1/fingerprint/users?search=${searchQuery}&includeEnrolled=true`,
        {
          headers: {
            'X-Device-ID': deviceCredentials.deviceId,
            'X-Device-Key': deviceCredentials.deviceKey,
            'Content-Type': 'application/json'
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
        console.log(data.users)
      } else {
        toast.error("Failed to load users");
      }
    } catch (error) {
      console.error("Error loading users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const loadEnrollments = async () => {
    if (!deviceCredentials) return;

    try {
      const response = await fetch(
        `/api/v1/fingerprint/enrollments?deviceId=${selectedDevice}`,
        {
          headers: {
            'X-Device-ID': deviceCredentials.deviceId,
            'X-Device-Key': deviceCredentials.deviceKey,
            'Content-Type': 'application/json'
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setEnrollments(data.enrollments || []);
      }
    } catch (error) {
      console.error("Error loading enrollments:", error);
    }
  };

  const handleUserSearch = async () => {
    if (!searchQuery.trim()) {
      loadUsers();
      return;
    }

    setLoading(true);
    try {
      if (!deviceCredentials) {
        toast.error("Device credentials not found");
        return;
      }

      const response = await fetch("/api/v1/fingerprint/users", {
        method: "POST",
        headers: {
          'X-Device-ID': deviceCredentials.deviceId,
          'X-Device-Key': deviceCredentials.deviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: searchQuery,
          searchType: searchQuery.includes("@") ? "email" : "name",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUsers([data.user]);
      } else {
        toast.error("User not found");
        setUsers([]);
      }
    } catch (error) {
      console.error("Error searching user:", error);
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  const startEnrollment = (user: User) => {
    setSelectedUser(user);
    setEnrollmentMode(true);
    setEnrollmentStep("scan-finger");
  };

  const simulateFingerScan = async (fingerIndex: number) => {
    if (!selectedUser || !selectedDevice) return;

    setLoading(true);
    try {
      if (!deviceCredentials) {
        toast.error("Device credentials not found");
        return;
      }

      // Generate a simulated external user ID (in real implementation, this comes from hardware)
      const externalUserId = `fp_${selectedUser.id}_${Date.now()}`;

      // For simulator devices, use the simulation endpoint to create enrollment event
      if (selectedDevice.includes('simulator')) {
        const response = await fetch("/api/v1/devices/simulate", {
          method: "POST",
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            device_id: deviceCredentials.deviceId,
            device_key: deviceCredentials.deviceKey,
            event_type: 'fingerprint_enroll',
            user_data: {
              external_user_id: externalUserId,
              fingerprint_id: externalUserId,
              user_name: selectedUser.name
            },
            additional_data: {
              confidence_score: Math.floor(Math.random() * 20) + 80,
              template_quality: 'excellent',
              finger_index: fingerIndex
            }
          }),
        });

        if (response.ok) {
          // Also create the actual fingerprint enrollment record
          const enrollResponse = await fetch("/api/v1/fingerprint/enroll", {
            method: "POST",
            headers: {
              'X-Device-ID': deviceCredentials.deviceId,
              'X-Device-Key': deviceCredentials.deviceKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              userId: selectedUser.id,
              externalUserId,
              fingerIndex,
              quality: Math.floor(Math.random() * 20) + 80,
            }),
          });

          if (enrollResponse.ok) {
            toast.success(
              `Fingerprint enrolled successfully for ${selectedUser.name}`
            );
            setEnrollmentStep("complete");

            // Refresh data
            loadUsers();
            loadEnrollments();

            // Reset after 2 seconds
            setTimeout(() => {
              setEnrollmentMode(false);
              setSelectedUser(null);
              setEnrollmentStep("select-user");
            }, 2000);
          } else {
            const error = await enrollResponse.json();
            toast.error(error.message || "Enrollment failed");
          }
        } else {
          const error = await response.json();
          toast.error(error.error || "Simulation failed");
        }
      } else {
        // For physical devices, use the direct enrollment endpoint
        const response = await fetch("/api/v1/fingerprint/enroll", {
          method: "POST",
          headers: {
            'X-Device-ID': deviceCredentials.deviceId,
            'X-Device-Key': deviceCredentials.deviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userId: selectedUser.id,
            externalUserId,
            fingerIndex,
            quality: Math.floor(Math.random() * 20) + 80,
          }),
        });

        if (response.ok) {
          toast.success(
            `Fingerprint enrolled successfully for ${selectedUser.name}`
          );
          setEnrollmentStep("complete");

          // Refresh data
          loadUsers();
          loadEnrollments();

          // Reset after 2 seconds
          setTimeout(() => {
            setEnrollmentMode(false);
            setSelectedUser(null);
            setEnrollmentStep("select-user");
          }, 2000);
        } else {
          const error = await response.json();
          toast.error(error.message || "Enrollment failed");
        }
      }
    } catch (error) {
      console.error("Error enrolling fingerprint:", error);
      toast.error("Enrollment failed");
    } finally {
      setLoading(false);
    }
  };

  const deleteEnrollment = async (enrollmentId: string) => {
    if (
      !confirm("Are you sure you want to delete this fingerprint enrollment?")
    )
      return;

    try {
      if (!deviceCredentials) {
        toast.error("Device credentials not found");
        return;
      }

      const response = await fetch(
        `/api/v1/fingerprint/enroll/${enrollmentId}`,
        {
          method: "DELETE",
          headers: {
            'X-Device-ID': deviceCredentials.deviceId,
            'X-Device-Key': deviceCredentials.deviceKey,
            'Content-Type': 'application/json'
          },
        }
      );

      if (response.ok) {
        toast.success("Fingerprint enrollment deleted");
        loadUsers();
        loadEnrollments();
      } else {
        toast.error("Failed to delete enrollment");
      }
    } catch (error) {
      console.error("Error deleting enrollment:", error);
      toast.error("Failed to delete enrollment");
    }
  };

  if (availableDevices.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5" />
            Fingerprint Management
          </CardTitle>
          <CardDescription>
            Manage fingerprint enrollments for gym members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No bridge devices are available. Please ensure at least one bridge
              device is online and paired.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5" />
            Fingerprint Management
          </CardTitle>
          <CardDescription>
            Manage fingerprint enrollments for gym members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Device Selection */}
            <div className="space-y-2">
              <Label htmlFor="device-select">Select Bridge Device</Label>
              <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a bridge device" />
                </SelectTrigger>
                <SelectContent>
                  {availableDevices.map((device) => (
                    <SelectItem key={device.deviceId} value={device.deviceId}>
                      {device.hostname} ({device.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedDevice && (
              <Tabs defaultValue="enroll" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="enroll">Enroll Users</TabsTrigger>
                  <TabsTrigger value="manage">Manage Enrollments</TabsTrigger>
                </TabsList>

                <TabsContent value="enroll" className="space-y-4">
                  {/* User Search */}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="Search by name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleUserSearch()
                        }
                      />
                    </div>
                    <Button onClick={handleUserSearch} disabled={loading}>
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Users List */}
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-4">Loading users...</div>
                    ) : users.length === 0 ? (
                      <div className="text-center py-4 text-muted-foreground">
                        No users found. Try searching for a specific user.
                      </div>
                    ) : (
                      users.map((user) => (
                        <Card key={user.id} className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">{user.name}</h4>
                                <Badge variant="outline">{user.role}</Badge>
                                {user.hasFingerprints && (
                                  <Badge variant="secondary">
                                    <Fingerprint className="h-3 w-3 mr-1" />
                                    {user.fingerprintEnrollments.length}{" "}
                                    enrolled
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {user.email}
                              </p>
                            </div>
                            <Button
                              onClick={() => startEnrollment(user)}
                              disabled={user.hasFingerprints}
                              size="sm"
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              Enroll Fingerprint
                            </Button>
                          </div>
                        </Card>
                      ))
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="manage" className="space-y-4">
                  {/* Enrollments Table */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Active Enrollments</CardTitle>
                      <CardDescription>
                        Manage existing fingerprint enrollments
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {enrollments.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          No fingerprint enrollments found for this device.
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>User</TableHead>
                              <TableHead>Finger</TableHead>
                              <TableHead>Quality</TableHead>
                              <TableHead>Enrolled</TableHead>
                              <TableHead>Last Used</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {enrollments.map((enrollment) => (
                              <TableRow key={enrollment.id}>
                                <TableCell>
                                  <div>
                                    <div className="font-medium">
                                      {enrollment.user.name}
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                      {enrollment.user.email}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {fingerNames[enrollment.fingerIndex]}
                                </TableCell>
                                <TableCell>
                                  {enrollment.quality ? (
                                    <Badge
                                      variant={
                                        enrollment.quality >= 90
                                          ? "default"
                                          : "secondary"
                                      }
                                    >
                                      {enrollment.quality}%
                                    </Badge>
                                  ) : (
                                    "-"
                                  )}
                                </TableCell>
                                <TableCell>
                                  {new Date(
                                    enrollment.enrolledAt
                                  ).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  {enrollment.lastUsedAt ? (
                                    <div className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {new Date(
                                        enrollment.lastUsedAt
                                      ).toLocaleDateString()}
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground">
                                      Never
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={
                                      enrollment.isActive
                                        ? "default"
                                        : "secondary"
                                    }
                                  >
                                    {enrollment.isActive
                                      ? "Active"
                                      : "Inactive"}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        deleteEnrollment(enrollment.id)
                                      }
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Enrollment Modal */}
      <Dialog open={enrollmentMode} onOpenChange={setEnrollmentMode}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Enroll Fingerprint</DialogTitle>
            <DialogDescription>
              {enrollmentStep === "scan-finger" &&
                selectedUser &&
                `Enrolling fingerprint for ${selectedUser.name}`}
              {enrollmentStep === "complete" &&
                "Enrollment completed successfully!"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {enrollmentStep === "scan-finger" && (
              <>
                <Alert>
                  <Fingerprint className="h-4 w-4" />
                  <AlertDescription>
                    Please select which finger to enroll and have the user place
                    their finger on the scanner.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-2 gap-2">
                  {fingerNames.map((fingerName, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      onClick={() => simulateFingerScan(index)}
                      disabled={loading}
                      className="justify-start"
                    >
                      <Fingerprint className="h-4 w-4 mr-2" />
                      {fingerName}
                    </Button>
                  ))}
                </div>
              </>
            )}

            {enrollmentStep === "complete" && (
              <div className="text-center py-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <p className="text-lg font-medium">
                  Fingerprint enrolled successfully!
                </p>
                <p className="text-sm text-muted-foreground">
                  The user can now use their fingerprint to check in and out.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEnrollmentMode(false);
                setSelectedUser(null);
                setEnrollmentStep("select-user");
              }}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
