import { NextResponse, type NextRequest } from "next/server";

// Optimistic gate only: real checks happen server-side in requireUser().
const PUBLIC = [/^\/login/, /^\/setup/, /^\/i\//, /^\/q\//];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();
  if (!req.cookies.get("tca_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|api/|manifest.webmanifest|favicon.ico|icon-|apple-touch-icon|.*\\.(?:png|svg|jpg|ico|txt)$).*)"],
};
