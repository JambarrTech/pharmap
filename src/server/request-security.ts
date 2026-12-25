import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store" };

function originOf(req: Request): string | null {
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host");
  let proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  if (!proto) {
    try {
      proto = new URL(req.url).protocol.replace(":", "");
    } catch {
      proto = "http";
    }
  }
  if (host) return `${proto}://${host}`;
  try {
    return new URL(req.url).origin;
  } catch {
    return null;
  }
}

export function assertSameOrigin(req: Request): NextResponse | null {
  const expected = originOf(req);
  if (!expected) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: NO_STORE });

  const origin = req.headers.get("origin");
  if (origin) {
    return origin === expected
      ? null
      : NextResponse.json({ error: "forbidden_origin" }, { status: 403, headers: NO_STORE });
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === expected
        ? null
        : NextResponse.json({ error: "forbidden_origin" }, { status: 403, headers: NO_STORE });
    } catch {
      return NextResponse.json({ error: "forbidden_origin" }, { status: 403, headers: NO_STORE });
    }
  }

  // Allow non-browser/legacy same-process callers that omit origin headers.
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "same-site" && secFetchSite !== "none") {
    return NextResponse.json({ error: "forbidden_origin" }, { status: 403, headers: NO_STORE });
  }
  return null;
}
