"use client";

import { api } from "./provider";

/**
 * Utility hook for using tRPC in client components
 */
export const useApi = api.useContext;
