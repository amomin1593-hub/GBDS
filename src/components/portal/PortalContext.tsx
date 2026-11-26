"use client";

import { createContext, useContext } from "react";
import type { AccessLevel } from "@/lib/constants";

export type Profile = { member_id: number | null; full_name: string; designation: string; access_level: AccessLevel };
type Ctx = { profile: Profile; canEdit: boolean; isAdmin: boolean };

const PortalCtx = createContext<Ctx | null>(null);

export function PortalProvider({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const value: Ctx = {
    profile,
    canEdit: profile.access_level === "Admin" || profile.access_level === "Coordinator",
    isAdmin: profile.access_level === "Admin",
  };
  return <PortalCtx.Provider value={value}>{children}</PortalCtx.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalCtx);
  if (!ctx) throw new Error("usePortal must be used inside the dashboard");
  return ctx;
}
