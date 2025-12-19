"use client";

import { getUserGyms } from "@/lib/actions/gymActions";
import { useEffect, useState } from "react";

interface GymOption {
  id: string;
  name: string;
  status: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  roleSource: "admin" | "staff" | "member" | "userRole";
}

export function useUserGyms() {
  const [gyms, setGyms] = useState<GymOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGyms = async () => {
    try {
      setIsLoading(true);
      const result = await getUserGyms();
      
      if (result.success) {
        setGyms(result.gyms || []);
        setError(null);
      } else {
        setError(result.error || "Failed to fetch gyms");
        setGyms([]);
      }
    } catch (err) {
      setError("An unexpected error occurred");
      setGyms([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGyms();
  }, []);

  return { gyms, isLoading, error, refetch: fetchGyms };
}
