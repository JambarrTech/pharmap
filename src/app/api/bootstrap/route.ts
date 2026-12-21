import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getBootstrap();
  return NextResponse.json({ ...data, serverHour: new Date().getHours() });
}
