import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

/**
 * Get authenticated session or throw an error.
 * Use in Server Actions to guard against unauthenticated calls.
 */
export async function requireAuth() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized: You must be logged in to perform this action.");
  }
  return session;
}

/**
 * Require a specific role. Throws if the user's role is not in the allowed list.
 */
export async function requireRole(...roles: string[]) {
  const session = await requireAuth();
  if (!roles.includes(session.user.role as string)) {
    throw new Error(`Forbidden: Requires role ${roles.join(" or ")}.`);
  }
  return session;
}
