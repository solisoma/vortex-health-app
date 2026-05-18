import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "vortex_session";
const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "fallback-dev-secret-change-in-prod"
);

type Role = "doctor" | "researcher" | "both";

async function getSessionRole(req: NextRequest): Promise<Role | null> {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return (payload.role as Role) ?? null;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");
  const isDoctor = pathname.startsWith("/home");
  const isResearcher = pathname.startsWith("/research");
  const isProtected = isDoctor || isResearcher;

  const role = await getSessionRole(req);

  // Not logged in → redirect to login for protected routes
  if (isProtected && !role) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Logged in → redirect away from auth pages to the right workspace
  if (isAuthPage && role) {
    const dest = role === "doctor" ? "/home" : "/research";
    return NextResponse.redirect(new URL(dest, req.nextUrl));
  }

  // Role enforcement: doctor trying to access /research
  if (isResearcher && role === "doctor") {
    return NextResponse.redirect(new URL("/home", req.nextUrl));
  }

  // Role enforcement: researcher trying to access /home
  if (isDoctor && role === "researcher") {
    return NextResponse.redirect(new URL("/research", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
