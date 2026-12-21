import { NextResponse } from "next/server";

/**
 * Vérifie le mot de passe admin envoyé dans l'en-tête `x-admin-password`.
 * Si ADMIN_PASSWORD n'est pas défini (dev), l'accès est laissé ouvert.
 */
export function requireAdmin(req: Request): NextResponse | null {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return null;
  const given = req.headers.get("x-admin-password") ?? "";
  if (given === expected) return null;
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}
