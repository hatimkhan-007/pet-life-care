import { prisma } from "../db";

export const DEFAULT_LOCATION = { latitude: 31.4004, longitude: 74.2146 }; // approximate map centre only; NOT a verified clinic pin
export async function getSettings() {
  return prisma.clinicSettings.upsert({ where: { singleton: true }, update: {}, create: { singleton: true } });
}
export async function getLocation() {
  return prisma.clinicLocation.upsert({ where: { singleton: true }, update: {}, create: { singleton: true, ...DEFAULT_LOCATION } });
}
export async function getHours() {
  const rows = await prisma.openingHours.findMany({ orderBy: { dayOfWeek: "asc" } });
  return rows;
}
