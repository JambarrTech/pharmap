import { NextResponse } from "next/server";
import { can } from "@/server/authz";
import { getAuth } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const user = await getAuth(req);
  if (!user) return NextResponse.json({ authenticated: false }, { headers: NO_STORE });
  return NextResponse.json(
    {
      authenticated: true,
      role: user.role,
      placeId: user.placeId,
      permissions: {
        placeWrite: can(user, "place:write", { type: "place" }),
        announcementWrite: can(user, "announcement:write", { type: "announcement" }),
        dutyWrite: can(user, "duty:write", { type: "duty" }),
        analyticsRead: can(user, "analytics:read", { type: "analytics" }),
        auditRead: can(user, "audit:read", { type: "audit" }),
      },
    },
    { headers: NO_STORE },
  );
}
