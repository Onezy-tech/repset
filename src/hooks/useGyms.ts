"use client";

import { useMemo } from "react";
import { api } from "@/trpc/provider";
import { GymStatus } from "@prisma/client";

export function useGyms({
  page,
  limit,
  search,
  status,
}: {
  page: number;
  limit: number;
  search: string;
  status: string; // "all" | GymStatus
}) {
  const queryStatus = status === "all" ? undefined : (status as GymStatus);

  const query = api.superAdmin.gyms.getAllGyms.useQuery(
    { page, limit, search, status: queryStatus },
    { keepPreviousData: true }
  );

  const gyms = query.data?.data?.gyms ?? [];
  const pagination = query.data?.data?.pagination;

  const stats = useMemo(() => {
    const total = pagination?.total ?? 0;
    const pending = gyms.filter(
      (g) => g.status === GymStatus.PENDING_APPROVAL
    ).length;
    const active = gyms.filter((g) => g.status === GymStatus.ACTIVE).length;
    const suspended = gyms.filter(
      (g) => g.status === GymStatus.SUSPENDED
    ).length;
    return { total, pending, active, suspended };
  }, [gyms, pagination?.total]);

  return { ...query, gyms, pagination, stats };
}
