import { auth } from "./auth";
import { prisma } from "./db";

export type GlobalRole = "HUB_OWNER" | "HUB_ADMIN" | "USER";
export type TripRole = "TRIP_OWNER" | "TRIP_ADMIN" | "PUBLISHER" | "PARTICIPANT";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  globalRole: GlobalRole;
  avatarKey: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, globalRole: true, isActive: true, avatarKey: true, sessionVersion: true },
  });
  if (!user || !user.isActive) return null;
  if ((session.user.sv ?? 0) !== user.sessionVersion) return null;
  return { id: user.id, email: user.email, name: user.name, globalRole: user.globalRole, avatarKey: user.avatarKey };
}

export function isHubAdmin(user: SessionUser | null): boolean {
  return !!user && (user.globalRole === "HUB_OWNER" || user.globalRole === "HUB_ADMIN");
}

export function isHubOwner(user: SessionUser | null): boolean {
  return !!user && user.globalRole === "HUB_OWNER";
}

export async function getTripRole(userId: string, tripId: string): Promise<TripRole | null> {
  const m = await prisma.tripMember.findFirst({
    where: { tripId, userId },
    select: { role: true },
  });
  return m?.role ?? null;
}

const TRIP_ADMIN_ROLES: TripRole[] = ["TRIP_OWNER", "TRIP_ADMIN"];
const PUBLISH_ROLES: TripRole[] = ["TRIP_OWNER", "TRIP_ADMIN", "PUBLISHER"];

export async function canManageTrip(user: SessionUser | null, tripId: string): Promise<boolean> {
  if (!user) return false;
  if (isHubAdmin(user)) return true;
  const role = await getTripRole(user.id, tripId);
  return !!role && TRIP_ADMIN_ROLES.includes(role);
}

export async function canPublishToTrip(user: SessionUser | null, tripId: string): Promise<boolean> {
  if (!user) return false;
  if (isHubAdmin(user)) return true;
  const role = await getTripRole(user.id, tripId);
  return !!role && PUBLISH_ROLES.includes(role);
}

export async function canViewTrip(user: SessionUser | null, tripId: string): Promise<boolean> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { isPublic: true, isArchived: true },
  });
  if (!trip) return false;
  if (trip.isPublic && !trip.isArchived) return true;
  if (!user) return false;
  if (isHubAdmin(user)) return true;
  const role = await getTripRole(user.id, tripId);
  return !!role;
}

export class ForbiddenError extends Error {
  constructor(message = "Geen toegang") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message = "Niet ingelogd") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export async function requireHubAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isHubAdmin(user)) throw new ForbiddenError();
  return user;
}

export async function requireTripManager(tripId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await canManageTrip(user, tripId))) throw new ForbiddenError();
  return user;
}

export async function requireTripPublisher(tripId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await canPublishToTrip(user, tripId))) throw new ForbiddenError();
  return user;
}

