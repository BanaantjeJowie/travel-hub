import { z } from "zod";

export const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Gebruik kleine letters, cijfers en koppeltekens");

export const tripSchema = z.object({
  title: z.string().min(2).max(160),
  slug: slugSchema,
  summary: z.string().max(400).optional().nullable(),
  description: z.string().max(20000).optional().nullable(),
  intro: z.string().max(20000).optional().nullable(),
  info: z.string().max(20000).optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  timezone: z.string().min(1).max(64).default("Europe/Brussels"),
  countries: z.array(z.string().max(80)).default([]),
  cities: z.array(z.string().max(80)).default([]),
  isPublic: z.boolean().default(false),
  requireApproval: z.boolean().default(true),
  authorId: z.string().nullable().optional(),
});

// Zod's .partial() keeps applying .default(), which would silently reset omitted
// fields on PATCH. This variant has no defaults so only supplied keys are updated.
export const tripPatchSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  slug: slugSchema.optional(),
  summary: z.string().max(400).optional().nullable(),
  description: z.string().max(20000).optional().nullable(),
  intro: z.string().max(20000).optional().nullable(),
  info: z.string().max(20000).optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  timezone: z.string().min(1).max(64).optional(),
  countries: z.array(z.string().max(80)).optional(),
  cities: z.array(z.string().max(80)).optional(),
  isPublic: z.boolean().optional(),
  requireApproval: z.boolean().optional(),
  authorId: z.string().nullable().optional(),
});

export const personSchema = z.object({
  displayName: z.string().min(2).max(120),
  slug: slugSchema,
  bio: z.string().max(2000).optional().nullable(),
  isPublic: z.boolean().default(true),
});

export const personPatchSchema = z.object({
  displayName: z.string().min(2).max(120).optional(),
  slug: slugSchema.optional(),
  bio: z.string().max(2000).optional().nullable(),
  isPublic: z.boolean().optional(),
});

export const daySchema = z.object({
  date: z.string().min(8),
  title: z.string().max(160).optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
});

export const activitySchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  startTime: z.string().max(10).optional().nullable(),
  endTime: z.string().max(10).optional().nullable(),
  category: z.string().max(60).optional().nullable(),
  locationId: z.string().optional().nullable(),
});

export const locationSchema = z.object({
  name: z.string().min(1).max(160),
  slug: slugSchema,
  country: z.string().max(80).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const journalSchema = z.object({
  title: z.string().min(2).max(200),
  slug: slugSchema,
  body: z.string().min(1).max(100000),
  dayId: z.string().optional().nullable(),
  tripLocationId: z.string().optional().nullable(),
});

export const mediaMetaSchema = z.object({
  title: z.string().max(200).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  credit: z.string().max(160).optional().nullable(),
  takenAt: z.string().optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  dayId: z.string().optional().nullable(),
  tripLocationId: z.string().optional().nullable(),
  personId: z.string().optional().nullable(),
});

export const inviteSchema = z.object({
  email: z.string().email(),
  tripId: z.string().optional().nullable(),
  role: z.enum(["TRIP_OWNER", "TRIP_ADMIN", "PUBLISHER", "PARTICIPANT"]).default("PARTICIPANT"),
});

export const registerSchema = z.object({
  token: z.string().min(10),
  name: z.string().min(2).max(120),
  password: z.string().min(10).max(200),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Naam is te kort").max(120),
  email: z.string().trim().toLowerCase().email("Ongeldig e-mailadres").max(200),
});

export const accountRequestSchema = z.object({
  name: z.string().trim().min(2, "Naam is te kort").max(120),
  email: z.string().trim().toLowerCase().email("Ongeldig e-mailadres").max(200),
  reason: z.string().trim().min(10, "Geef wat meer uitleg").max(2000),
  website: z.string().max(0).optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Vul je huidige wachtwoord in").max(200),
  newPassword: z.string().min(10, "Wachtwoord moet minstens 10 tekens zijn").max(200),
});

export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
