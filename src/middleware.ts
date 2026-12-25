import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "pharmap_session";
const NO_STORE = "no-store";

function csp(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://a.tile.openstreetmap.org https://b.tile.openstreetmap.org https://c.tile.openstreetmap.org https://*.tile.openstreetmap.org",
    "font-src 'self' data:",
    "connect-src 'self' https://*.neon.tech wss://*.neon.tech https://a.tile.openstreetmap.org https://b.tile.openstreetmap.org https://c.tile.openstreetmap.org https://*.tile.openstreetmap.org https://routing.openstreetmap.de",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

function setHeaders(res: NextResponse, policy: string): void {
  res.headers.set("Content-Security-Policy", policy);
  res.headers.set("Cache-Control", NO_STORE);
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
}

export function middleware(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = csp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);

  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin") {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    const valid = Boolean(token && /^[A-Za-z0-9_-]{30,100}$/.test(token));
    if (!valid) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      const redirect = NextResponse.redirect(url);
      setHeaders(redirect, policy);
      return redirect;
    }
  }

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  setHeaders(res, policy);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|onboard-init.js|sw.js).*)"],
};
