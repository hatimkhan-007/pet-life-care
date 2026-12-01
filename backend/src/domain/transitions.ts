import type { AppointmentStatus } from "@prisma/client";

export const TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
  NO_SHOW: [],
};
export const ACTIVE_STATUSES: readonly AppointmentStatus[] = ["PENDING", "CONFIRMED"];

export const canTransition = (from: AppointmentStatus, to: AppointmentStatus) => TRANSITIONS[from].includes(to);
export const isActive = (s: AppointmentStatus) => ACTIVE_STATUSES.includes(s);
