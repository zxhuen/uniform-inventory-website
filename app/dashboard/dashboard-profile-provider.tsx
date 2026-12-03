"use client";

import { createContext, useContext } from "react";
import type { BackendUser } from "@/features/auth/services/backend-auth";

const DashboardProfileContext = createContext<BackendUser | null>(null);

export function DashboardProfileProvider({
  profile,
  children,
}: {
  profile: BackendUser;
  children: React.ReactNode;
}) {
  return (
    <DashboardProfileContext.Provider value={profile}>
      {children}
    </DashboardProfileContext.Provider>
  );
}

export function useDashboardProfile() {
  const profile = useContext(DashboardProfileContext);

  if (!profile) {
    throw new Error("Dashboard profile is unavailable.");
  }

  return profile;
}
