import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth/auth";
import { AppError } from "@/server/errors";

export type Role = "OWNER" | "TECHNICIAN";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  businessId: string;
};

// `cache` makes a layout and a page share one session read per request
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

// Returns the signed-in user, or null. A user without a business gets null
// on purpose: they must not have access to anything.
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session) return null;

  const { id, name, email, role, businessId } = session.user;
  if (!businessId) return null;

  return { id, name, email, role: role as Role, businessId };
}

// For pages and layouts: sends visitors to /login
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// For pages that only owners may open: technicians go to their own screen
export async function requireOwner(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "OWNER") redirect("/technician");
  return user;
}

// For route handlers: throws instead of redirecting. handleRouteError turns the
// AppError into { error: { code, message } } with status 401.
// A user without a business gets null from getCurrentUser, so they get 401 too.
export async function requireApiUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in", 401);
  return user;
}